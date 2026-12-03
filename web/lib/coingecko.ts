import "server-only";
import { connection } from "next/server";
import {
  fetchJson, HttpError, permanent, readShared, resilient, report, Skipped, Stamped, writeShared, type LiveResult,
} from "@/lib/livefetch";
import { nyDate } from "@/lib/market";

// Live CoinGecko data, fetched and cached on the server only. The API key comes from the
// COINGECKO_API_KEY environment variable and is never sent to the browser or written to logs.
// Retries, the last good snapshot and logging live in lib/livefetch.ts.
//
// Free fallback: if COINGECKO_DEMO_API_KEY is set and the Pro API rejects the key (401 or 403, e.g. once the
// Analyst plan ends), requests go to the free Demo API instead, and Pro is tried again after an hour. All three
// endpoints used here are on the Demo plan. Without COINGECKO_DEMO_API_KEY, nothing changes.
//
// Demo call budget (10,000 calls a month, 100 a minute). In Demo mode every call passes a gate shared by all
// server instances (Runtime Cache): an endpoint is called at most once per window, whatever the traffic, and
// visitors in between get the stored answer. No automatic retry in Demo mode, so one refresh is one call.
//   prices  one call for all 16 tokens, every 10 minutes    at most 144 a day
//   pools   per token, every 6 hours (16 x 4)                at most  64 a day
//   closes  per token: at the close, then at most once an    at most  64 a day
//           hour until the close-hour point appears (it is
//           published some time after the hour), capped at
//           4 calls per token per New York day (16 x 4)
//   weekend  last weekend on /finding: one call per stock    at most  26 a day
//           once Monday's point is out (14 a week); a stock
//           not out yet is asked again at most once an hour,
//           capped at 26 calls a day in all
//   worst case                                               at most 298 a day (about 9,200 a month)
// Pro mode does not use the gate and behaves as before.

const PRO = "https://pro-api.coingecko.com/api/v3";
const DEMO = "https://api.coingecko.com/api/v3";
const PRO_RECHECK = 60 * 60_000; // after Pro rejects the key, use Demo for an hour before trying Pro again
const PRICE_TTL = 60_000; // current prices: reused for 60 seconds
const POOL_TTL = 5 * 60_000; // Solana pools: reused for 5 minutes
const CLOSE_RETRY = 5 * 60_000; // a close that could not be fetched is retried after 5 minutes
const HOUR = 3_600_000;
export const DEMO_PRICE_EVERY = 10 * 60_000;
const DEMO_POOL_EVERY = 6 * HOUR;
const DEMO_CLOSE_RETRY = HOUR; // a close whose point is not published yet is asked again after an hour
const DEMO_CLOSE_PER_DAY = 4; // close calls per token per New York day, so retries never break the budget
const DEMO_TIMEOUT = [4_000]; // one try, no retry
const DEMO_WEEKEND_RETRY = HOUR; // last weekend: a stock whose Monday point is not out yet is asked again after an hour
const DEMO_WEEKEND_PER_DAY = 26; // last weekend: calls per New York day, all stocks together

export type Prices = { prices: Record<string, number> };

let proRejectedAt: number | null = null; // when Pro last rejected the key (this instance), else null

/** True when this instance is using the Demo API: Pro rejected the key within the last hour, or there is no Pro key. */
export function demoMode(): boolean {
  if (!process.env.COINGECKO_DEMO_API_KEY) return false;
  if (!process.env.COINGECKO_API_KEY) return true;
  return proRejectedAt !== null && Date.now() - proRejectedAt < PRO_RECHECK;
}

/**
 * One Demo call budget slot: `key` names what is limited and `every` is the shortest gap between calls.
 * `perDay` (optional) also caps the calls under its key per New York day, shared across slots.
 */
type Gate = { key: string; every: number; perDay?: { key: string; max: number } };
type GateRecord = { triedAt: number; ok: boolean; query?: string; data?: unknown; dataAt?: number };
/** at: when a shared copy was fetched (Demo mode), or null for a fresh answer. */
type Answer = { data: unknown; at: number | null };

async function get(path: string, params: Record<string, string>, gate: Gate): Promise<Answer> {
  const proKey = process.env.COINGECKO_API_KEY;
  const demoKey = process.env.COINGECKO_DEMO_API_KEY;
  const query = `${path}?${new URLSearchParams(params)}`;
  const label = `CoinGecko ${path.split("/")[1]}`;

  if (demoKey && demoMode()) return demoGet(query, label, demoKey, gate);
  if (!proKey) throw new Error("COINGECKO_API_KEY is not set");
  try {
    const data = await fetchJson(`${PRO}${query}`, { "x-cg-pro-api-key": proKey, accept: "application/json" }, label);
    proRejectedAt = null;
    return { data, at: null };
  } catch (err) {
    const rejected = err instanceof HttpError && (err.status === 401 || err.status === 403);
    if (!demoKey || !rejected) throw err;
    if (proRejectedAt === null) console.warn(`[CoinGecko] Pro API rejected the key (${err.status}); using the Demo API`);
    proRejectedAt = Date.now();
    return demoGet(query, label, demoKey, gate);
  }
}

/**
 * A Demo call through the shared gate. Within the window, the stored answer is reused (with its real fetch time)
 * and no call is made. The slot is claimed before the call, so other instances reuse the stored answer meanwhile.
 * A failed call also uses up its slot; until the next one, callers fall back to the last good snapshot.
 */
async function demoGet(query: string, label: string, key: string, gate: Gate): Promise<Answer> {
  const id = `cg-demo:${gate.key}`;
  const ttl = Math.ceil(gate.every / 1000) + 60;
  const rec = await readShared<GateRecord>(id);
  const now = Date.now();
  if (rec && now - rec.triedAt < gate.every) {
    if (rec.ok && rec.query === query && rec.data !== undefined && rec.dataAt !== undefined) return { data: rec.data, at: rec.dataAt };
    throw new Skipped(`${label} (Demo): next call not due yet`);
  }
  if (gate.perDay) {
    const dayId = `cg-demo-day:${gate.perDay.key}:${nyDate(now)}`;
    const used = (await readShared<number>(dayId)) ?? 0;
    if (used >= gate.perDay.max) throw new Skipped(`${label} (Demo): daily cap reached`);
    await writeShared(dayId, used + 1, 26 * 3600);
  }
  await writeShared<GateRecord>(id, { ...rec, triedAt: now, ok: rec?.ok ?? false }, ttl); // claim the slot
  try {
    const data = await fetchJson(`${DEMO}${query}`, { "x-cg-demo-api-key": key, accept: "application/json" },
      `${label} (Demo)`, DEMO_TIMEOUT);
    const at = Date.now();
    await writeShared<GateRecord>(id, { triedAt: now, ok: true, query, data, dataAt: at }, ttl);
    return { data, at };
  } catch (err) {
    await writeShared<GateRecord>(id, { triedAt: now, ok: false }, ttl);
    throw err;
  }
}

/** A value with the time its source data was fetched, when that was earlier than now. */
const stamp = <T,>(value: T, at: number | null) => (at === null ? value : new Stamped(value, at));

const closeCache = new Map<string, { at: number; value: number | null; pending?: Promise<number | null> }>();

/** Current USD prices for all assets: one call. Null only if CoinGecko fails and no earlier prices exist. */
export async function getPrices(coinIds: string[]): Promise<LiveResult<Prices> | null> {
  return resilient(`cg-prices:${coinIds.join(",")}`, PRICE_TTL, async () => {
    const ids = coinIds.join(",");
    const answer = await get("/simple/price", { ids, vs_currencies: "usd" }, { key: `prices:${ids}`, every: DEMO_PRICE_EVERY });
    const data = answer.data as Record<string, { usd?: number }>;
    const prices: Record<string, number> = {};
    for (const id of coinIds) if (typeof data[id]?.usd === "number") prices[id] = data[id].usd as number;
    if (Object.keys(prices).length === 0) throw new Error("CoinGecko returned no prices");
    return stamp({ prices }, answer.at);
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
    const answer = await get(`/onchain/networks/solana/tokens/${mint}/pools`, { include: "dex,base_token,quote_token" },
      { key: `pools:${mint}`, every: DEMO_POOL_EVERY });
    const data = answer.data as { data?: PoolData[]; included?: Included[] };
    const names = new Map((data.included ?? []).map((i) => [i.id, i.attributes.name ?? i.attributes.symbol ?? ""]));
    const symbols = new Map((data.included ?? []).filter((i) => i.type === "token").map((i) => [i.id, i.attributes.symbol ?? ""]));
    const pools = (data.data ?? [])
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
    return stamp(pools, answer.at);
  });
}

/**
 * One token's hourly prices between two instants (ms), for last weekend on the Finding page (lib/last-weekend.ts).
 * Same endpoint and parameters as the research (scripts/pull_history.py). Throws if the call fails or is not due.
 */
export async function getHourlyRange(coinId: string, from: number, to: number): Promise<[number, number][]> {
  const answer = await get(`/coins/${coinId}/market_chart/range`, {
    vs_currency: "usd", interval: "hourly", from: String(Math.floor(from / 1000)), to: String(Math.floor(to / 1000)),
  }, { key: `weekend:${coinId}:${to}`, every: DEMO_WEEKEND_RETRY, perDay: { key: "weekend", max: DEMO_WEEKEND_PER_DAY } });
  return (answer.data as { prices?: [number, number][] }).prices ?? [];
}

/**
 * The token's hourly price at the last official close hour: the same rule as F in analysis_plan.md.
 * Only a point stamped exactly on that hour counts; if there is none, the close is missing (no nearest-point
 * fallback). Successful values are kept (shared across instances) until the next close; failures are retried after
 * 5 minutes, or in Demo mode at most once an hour and 4 times per token per New York day.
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
        const answer = await get(`/coins/${coinId}/market_chart/range`, {
          vs_currency: "usd", interval: "hourly",
          from: String(Math.floor((closeMs - 3 * HOUR) / 1000)), to: String(Math.floor((closeMs + HOUR) / 1000)),
        }, { key: `close:${coinId}:${closeMs}`, every: DEMO_CLOSE_RETRY, perDay: { key: `close:${coinId}`, max: DEMO_CLOSE_PER_DAY } });
        const data = answer.data as { prices?: [number, number][] };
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
