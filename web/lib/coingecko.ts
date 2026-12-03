import "server-only";
import { connection } from "next/server";
import { fetchJson, HttpError, permanent, resilient, report, type LiveResult } from "@/lib/livefetch";

// Live CoinGecko data, fetched and cached on the server only. The API key comes from the
// COINGECKO_API_KEY environment variable and is never sent to the browser or written to logs.
// Retries, the last good snapshot and logging live in lib/livefetch.ts.
//
// Free fallback: if COINGECKO_DEMO_API_KEY is set and the Pro API rejects the key (401 or 403, e.g. once the
// Analyst plan ends), requests go to the free Demo API instead, and Pro is tried again after an hour. All three
// endpoints used here are on the Demo plan. Without COINGECKO_DEMO_API_KEY, nothing changes.

const PRO = "https://pro-api.coingecko.com/api/v3";
const DEMO = "https://api.coingecko.com/api/v3";
const PRO_RECHECK = 60 * 60_000; // after Pro rejects the key, use Demo for an hour before trying Pro again
const PRICE_TTL = 60_000; // current prices: reused for 60 seconds
const POOL_TTL = 5 * 60_000; // Solana pools: reused for 5 minutes
const CLOSE_RETRY = 5 * 60_000; // a close that could not be fetched is retried after 5 minutes
const HOUR = 3_600_000;

export type Prices = { prices: Record<string, number> };

let proRejectedAt: number | null = null; // when Pro last rejected the key (this instance), else null

async function get(path: string, params: Record<string, string>): Promise<unknown> {
  const proKey = process.env.COINGECKO_API_KEY;
  const demoKey = process.env.COINGECKO_DEMO_API_KEY;
  const query = `${path}?${new URLSearchParams(params)}`;
  const label = `CoinGecko ${path.split("/")[1]}`;
  const demo = (key: string) =>
    fetchJson(`${DEMO}${query}`, { "x-cg-demo-api-key": key, accept: "application/json" }, `${label} (Demo)`);

  const proResting = proRejectedAt !== null && Date.now() - proRejectedAt < PRO_RECHECK;
  if (demoKey && (!proKey || proResting)) return demo(demoKey);
  if (!proKey) throw new Error("COINGECKO_API_KEY is not set");
  try {
    const data = await fetchJson(`${PRO}${query}`, { "x-cg-pro-api-key": proKey, accept: "application/json" }, label);
    proRejectedAt = null;
    return data;
  } catch (err) {
    const rejected = err instanceof HttpError && (err.status === 401 || err.status === 403);
    if (!demoKey || !rejected) throw err;
    if (proRejectedAt === null) console.warn(`[CoinGecko] Pro API rejected the key (${err.status}); using the Demo API`);
    proRejectedAt = Date.now();
    return demo(demoKey);
  }
}

const closeCache = new Map<string, { at: number; value: number | null; pending?: Promise<number | null> }>();

/** Current USD prices for all assets: one call. Null only if CoinGecko fails and no earlier prices exist. */
export async function getPrices(coinIds: string[]): Promise<LiveResult<Prices> | null> {
  return resilient(`cg-prices:${coinIds.join(",")}`, PRICE_TTL, async () => {
    const data = (await get("/simple/price", { ids: coinIds.join(","), vs_currencies: "usd" })) as
      Record<string, { usd?: number }>;
    const prices: Record<string, number> = {};
    for (const id of coinIds) if (typeof data[id]?.usd === "number") prices[id] = data[id].usd as number;
    if (Object.keys(prices).length === 0) throw new Error("CoinGecko returned no prices");
    return { prices };
  });
}

export type Pool = { address: string; dex: string; pair: string; liquidityUsd: number; volume24hUsd: number };

const QUOTE_SIDES = new Set(["USDC", "USDT", "SOL", "WSOL"]);

type Included = { id: string; type: string; attributes: { name?: string; symbol?: string } };
type PoolData = {
  attributes: { address: string; name: string; reserve_in_usd?: string; volume_usd?: { h24?: string } };
  relationships: { dex: { data: { id: string } }; base_token: { data: { id: string } }; quote_token: { data: { id: string } } };
};

/**
 * The token's top Solana pools (CoinGecko on-chain / GeckoTerminal data): pools that pair it with USDC, USDT or SOL,
 * by liquidity. Pools against meme coins and other tokens are left out (same rule as feasibility_cheapest.md).
 */
export async function getPools(mint: string, limit = 5): Promise<LiveResult<Pool[]> | null> {
  await connection(); // request-time data: never run while prerendering
  return resilient(`cg-pools:${mint}`, POOL_TTL, async () => {
    const data = (await get(`/onchain/networks/solana/tokens/${mint}/pools`, { include: "dex,base_token,quote_token" })) as
      { data?: PoolData[]; included?: Included[] };
    const names = new Map((data.included ?? []).map((i) => [i.id, i.attributes.name ?? i.attributes.symbol ?? ""]));
    const symbols = new Map((data.included ?? []).filter((i) => i.type === "token").map((i) => [i.id, i.attributes.symbol ?? ""]));
    return (data.data ?? [])
      .map((p) => {
        const r = p.relationships;
        const otherId = r.base_token.data.id.endsWith(mint) ? r.quote_token.data.id : r.base_token.data.id;
        return { pool: p, other: (symbols.get(otherId) ?? "").toUpperCase(), dex: names.get(r.dex.data.id) || r.dex.data.id };
      })
      .filter((x) => QUOTE_SIDES.has(x.other))
      .map(({ pool, dex }) => ({
        address: pool.attributes.address, dex, pair: pool.attributes.name,
        liquidityUsd: Number(pool.attributes.reserve_in_usd ?? 0), volume24hUsd: Number(pool.attributes.volume_usd?.h24 ?? 0),
      }))
      .sort((a, b) => b.liquidityUsd - a.liquidityUsd)
      .slice(0, limit);
  });
}

/**
 * The token's hourly price at the last official close hour: the same rule as F in analysis_plan.md.
 * Only a point stamped exactly on that hour counts; if there is none, the close is missing (no nearest-point
 * fallback). Successful values are kept (shared across instances); failures are retried after 5 minutes.
 * The analysis also dropped spike hours, which needs the 3 hours after the close, so that check is not made live.
 */
export async function getClose(coinId: string, closeMs: number): Promise<number | null> {
  const key = `${coinId}:${closeMs}`;
  const hit = closeCache.get(key);
  if (hit?.pending) return hit.pending;
  if (hit && (hit.value !== null || Date.now() - hit.at < CLOSE_RETRY)) return hit.value;
  const pending = (async () => {
    try {
      // A close never changes once known, so it is kept in the shared last good store and reused by every instance.
      return await permanent(`cg-close:${coinId}:${closeMs}`, async () => {
        const data = (await get(`/coins/${coinId}/market_chart/range`, {
          vs_currency: "usd", interval: "hourly",
          from: String(Math.floor((closeMs - 3 * HOUR) / 1000)), to: String(Math.floor((closeMs + HOUR) / 1000)),
        })) as { prices?: [number, number][] };
        const point = data.prices?.find(([t]) => t === closeMs);
        return point ? point[1] : null;
      });
    } catch (err) {
      report(`close ${coinId}`, err);
      return null;
    }
  })();
  closeCache.set(key, { at: Date.now(), value: null, pending });
  const value = await pending;
  closeCache.set(key, { at: Date.now(), value });
  for (const k of closeCache.keys()) if (!k.endsWith(`:${closeMs}`)) closeCache.delete(k); // drop older closes
  return value;
}
