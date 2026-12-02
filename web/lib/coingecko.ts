import "server-only";
import { connection } from "next/server";

// Live CoinGecko data, fetched and cached on the server only. The API key comes from the
// COINGECKO_API_KEY environment variable and is never sent to the browser or written to logs.

const BASE = "https://pro-api.coingecko.com/api/v3";
const PRICE_TTL = 60_000; // current prices: cached for 60 seconds
const FAIL_TTL = 15_000; // after a failed price call, wait before trying again
const CLOSE_RETRY = 5 * 60_000; // a close that could not be fetched is retried after 5 minutes
const HOUR = 3_600_000;

export type Prices = { prices: Record<string, number>; fetchedAt: number };

async function get(path: string, params: Record<string, string>): Promise<unknown> {
  const key = process.env.COINGECKO_API_KEY;
  if (!key) throw new Error("COINGECKO_API_KEY is not set");
  const url = `${BASE}${path}?${new URLSearchParams(params)}`;
  const res = await fetch(url, {
    headers: { "x-cg-pro-api-key": key, accept: "application/json" },
    cache: "no-store",
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) throw new Error(`CoinGecko ${path.split("/")[1]} returned ${res.status}`);
  return res.json();
}

// Cross-request caches. They hold public market data only, never anything about a visitor.
let priceCache: { at: number; value: Prices | null; pending?: Promise<Prices | null> } = { at: 0, value: null };
const closeCache = new Map<string, { at: number; value: number | null; pending?: Promise<number | null> }>();

/** Current USD prices for all assets: one call, cached for 60 seconds. Null if unavailable. */
export async function getPrices(coinIds: string[]): Promise<Prices | null> {
  const now = Date.now();
  const ttl = priceCache.value ? PRICE_TTL : FAIL_TTL;
  if (priceCache.at && now - priceCache.at < ttl) return priceCache.value;
  if (priceCache.pending) return priceCache.pending;
  const pending = (async () => {
    try {
      const data = (await get("/simple/price", { ids: coinIds.join(","), vs_currencies: "usd" })) as
        Record<string, { usd?: number }>;
      const prices: Record<string, number> = {};
      for (const id of coinIds) if (typeof data[id]?.usd === "number") prices[id] = data[id].usd as number;
      if (Object.keys(prices).length === 0) throw new Error("CoinGecko returned no prices");
      return { prices, fetchedAt: Date.now() };
    } catch (err) {
      console.error(`[prices] ${(err as Error).message}`);
      return null;
    }
  })();
  priceCache = { ...priceCache, pending };
  const value = await pending;
  priceCache = { at: Date.now(), value };
  return value;
}

export type Pool = { address: string; dex: string; pair: string; liquidityUsd: number; volume24hUsd: number };

const POOL_TTL = 5 * 60_000; // Solana pools: cached for 5 minutes
const QUOTE_SIDES = new Set(["USDC", "USDT", "SOL", "WSOL"]);
const poolCache = new Map<string, { at: number; value: Pool[] | null; pending?: Promise<Pool[] | null> }>();

type Included = { id: string; type: string; attributes: { name?: string; symbol?: string } };
type PoolData = {
  attributes: { address: string; name: string; reserve_in_usd?: string; volume_usd?: { h24?: string } };
  relationships: { dex: { data: { id: string } }; base_token: { data: { id: string } }; quote_token: { data: { id: string } } };
};

/**
 * The token's top Solana pools (CoinGecko on-chain / GeckoTerminal data): pools that pair it with USDC, USDT or SOL,
 * by liquidity. Pools against meme coins and other tokens are left out (same rule as feasibility_cheapest.md).
 */
export async function getPools(mint: string, limit = 5): Promise<Pool[] | null> {
  await connection(); // request-time data: never run while prerendering
  const hit = poolCache.get(mint);
  if (hit?.pending) return hit.pending;
  if (hit && Date.now() - hit.at < (hit.value ? POOL_TTL : FAIL_TTL)) return hit.value;
  const pending = (async () => {
    try {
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
    } catch (err) {
      console.error(`[pools ${mint.slice(0, 6)}] ${(err as Error).message}`);
      return null;
    }
  })();
  poolCache.set(mint, { at: Date.now(), value: null, pending });
  const value = await pending;
  poolCache.set(mint, { at: Date.now(), value });
  return value;
}

/**
 * The token's hourly price at the last official close hour: the same rule as F in analysis_plan.md.
 * Only a point stamped exactly on that hour counts; if there is none, the close is missing (no nearest-point
 * fallback). Successful values are kept until the next close; failures are retried after 5 minutes.
 * The analysis also dropped spike hours, which needs the 3 hours after the close, so that check is not made live.
 */
export async function getClose(coinId: string, closeMs: number): Promise<number | null> {
  const key = `${coinId}:${closeMs}`;
  const hit = closeCache.get(key);
  if (hit?.pending) return hit.pending;
  if (hit && (hit.value !== null || Date.now() - hit.at < CLOSE_RETRY)) return hit.value;
  const pending = (async () => {
    try {
      const data = (await get(`/coins/${coinId}/market_chart/range`, {
        vs_currency: "usd", interval: "hourly",
        from: String(Math.floor((closeMs - 3 * HOUR) / 1000)), to: String(Math.floor((closeMs + HOUR) / 1000)),
      })) as { prices?: [number, number][] };
      const point = data.prices?.find(([t]) => t === closeMs);
      return point ? point[1] : null;
    } catch (err) {
      console.error(`[close ${coinId}] ${(err as Error).message}`);
      return null;
    }
  })();
  closeCache.set(key, { at: Date.now(), value: null, pending });
  const value = await pending;
  closeCache.set(key, { at: Date.now(), value });
  for (const k of closeCache.keys()) if (!k.endsWith(`:${closeMs}`)) closeCache.delete(k); // drop older closes
  return value;
}
