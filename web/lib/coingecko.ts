import "server-only";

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
