import "server-only";
import { connection } from "next/server";
import { fetchJson, peek, readShared, report, resilient, UpstreamError, writeShared, type LiveResult } from "@/lib/livefetch";
import { nyDate } from "@/lib/market";

// "Price impact, before fees · estimated by Jupiter": buy and sell quotes for $100 and $1,000 in USDC on Solana,
// from Jupiter's free keyless API (same approach as scripts/quote_check.py). Server-side, reused 60 seconds.
// Retries, the last good snapshot and logging live in lib/livefetch.ts.
// Endpoints checked on 2 Dec 2026 against developers.jup.ag: Price API v3 (`ids`, returns usdPrice and decimals)
// and the swap v1 quote endpoint (inputMint, outputMint, amount, slippageBps; returns outAmount).
// The API key, if set, comes from the JUPITER_API_KEY environment variable (server only, sent in the x-api-key
// header, never logged). Without it the keyless limit applies: 30 requests per minute in total, so prices are
// fetched in one batch for all tokens.

const BASE = "https://api.jup.ag";
const USDC = "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v";
const USDC_DECIMALS = 6;
const TTL = 60_000;
export const TRADE_SIZES = [100, 1_000] as const;

/**
 * buyImpactPct and sellImpactPct: Jupiter's own price-impact figure for each quote, in % (what scripts/quote_check.py
 * reports as "impact"). This is the cost shown on the site. buyPct and sellPct: the quote against Jupiter's current
 * price, shown as a secondary "vs Jupiter price" line; it can be negative when a quote beats that price.
 */
export type Cost = {
  usd: number; buyPct: number | null; sellPct: number | null; buyImpactPct: number | null; sellImpactPct: number | null;
};
export type Costs = { price: number; costs: Cost[] };

/** Where a token page keeps its last good quotes (lib/livefetch.ts). */
const costsKey = (mint: string) => `jup-costs:${mint}`;

function jupiterHeaders(): Record<string, string> {
  const key = process.env.JUPITER_API_KEY?.trim();
  return key ? { accept: "application/json", "x-api-key": key } : { accept: "application/json" };
}

let requests = 0; // requests sent to Jupiter by this server instance, retries included (read by the check's daily cap)
const getJson = (path: string, params: Record<string, string>) =>
  fetchJson(`${BASE}${path}?${new URLSearchParams(params)}`, jupiterHeaders(), `Jupiter ${path}`, undefined, () => { requests++; });

type PriceInfo = { usdPrice: number; decimals: number };

/** Current Jupiter prices and decimals for all mints in one call (reused for 60 s, shared by every token page). */
function getPrices(mints: string[]): Promise<LiveResult<Record<string, PriceInfo>> | null> {
  const key = mints.join(",");
  return resilient(`jup-prices:${key}`, TTL, async () => {
    const data = (await getJson("/price/v3", { ids: key })) as Record<string, Partial<PriceInfo>>;
    const out: Record<string, PriceInfo> = {};
    for (const [mint, v] of Object.entries(data)) {
      if (typeof v?.usdPrice === "number" && typeof v?.decimals === "number") out[mint] = { usdPrice: v.usdPrice, decimals: v.decimals };
    }
    return out;
  });
}

/** A quote's output amount, and Jupiter's priceImpactPct in % (x 100, as scripts/quote_check.py does). */
type Quote = { out: bigint; impactPct: number | null };

async function quote(inputMint: string, outputMint: string, amount: bigint): Promise<Quote | null> {
  try {
    const q = (await getJson("/swap/v1/quote", { inputMint, outputMint, amount: amount.toString(), slippageBps: "50" })) as
      { outAmount?: string; priceImpactPct?: string };
    if (!q.outAmount) return null;
    const impact = typeof q.priceImpactPct === "string" && q.priceImpactPct.trim() !== "" ? 100 * Number(q.priceImpactPct) : NaN;
    return { out: BigInt(q.outAmount), impactPct: Number.isFinite(impact) ? impact : null };
  } catch (err) {
    report("jupiter quote", err);
    return null;
  }
}

/**
 * The cost of each trade is Jupiter's price impact for its quote. Alongside it, each quote against Jupiter's current
 * price, in % (positive: worse than that price):
 *   buy:  (USDC spent / tokens received) / price - 1
 *   sell: 1 - USDC received / (USD value of the tokens sold at the current price)
 * Quotes include DEX fees; they exclude slippage beyond the quote and Solana network fees.
 * Everything is only computed against a fresh price: if Jupiter's price is delayed or every quote fails, the whole
 * table falls back to its own last good snapshot, so prices and quotes always come from the same moment.
 */
export async function getCosts(mint: string, allMints: string[]): Promise<LiveResult<Costs> | null> {
  await connection(); // request-time data: never run while prerendering
  return resilient(costsKey(mint), TTL, async () => {
    const prices = await getPrices(allMints);
    if (!prices || prices.delayed) throw new UpstreamError("Jupiter price unavailable");
    const info = prices.value[mint];
    if (!info) throw new UpstreamError("Jupiter has no price for this token");
    const unit = BigInt(10) ** BigInt(info.decimals);
    const results = await Promise.all(TRADE_SIZES.flatMap((usd) => {
      const sellTokens = BigInt(Math.round((usd / info.usdPrice) * Number(unit)));
      return [
        quote(USDC, mint, BigInt(usd) * BigInt(10) ** BigInt(USDC_DECIMALS)), // buy: USDC -> token
        quote(mint, USDC, sellTokens), // sell: $usd worth of token -> USDC
      ];
    }));
    const costs = TRADE_SIZES.map((usd, i) => {
      const bought = results[2 * i]?.out;
      const received = results[2 * i + 1]?.out;
      const sellTokens = Math.round((usd / info.usdPrice) * Number(unit)) / Number(unit);
      const buyPct = bought ? (usd / (Number(bought) / Number(unit)) / info.usdPrice - 1) * 100 : null;
      const sellPct = received ? (1 - Number(received) / 10 ** USDC_DECIMALS / (sellTokens * info.usdPrice)) * 100 : null;
      return {
        usd, buyPct, sellPct, buyImpactPct: results[2 * i]?.impactPct ?? null, sellImpactPct: results[2 * i + 1]?.impactPct ?? null,
      };
    });
    if (costs.every((c) => c.buyPct === null && c.sellPct === null)) throw new UpstreamError("every Jupiter quote failed");
    return { price: info.usdPrice, costs };
  });
}

// The homepage's Sunday check asks for one token's live sell impact when a visitor picks a stock or an amount.
// It reuses the token's quotes if they are at most 10 minutes old (fetched by a token page or by the check).
// Otherwise it refreshes them through getCosts, the token pages' own cached function: one price call and four quotes
// (buy and sell, $100 and $1,000), so both amounts come from one refresh. One refresh per token at a time on each
// server instance, and at most 300 Jupiter calls a New York day for the check, shared by every instance (Runtime
// Cache). Each refresh first reserves the most it could send (5 calls, each with its one retry: 10), then gives back
// what it did not send, so a refresh answered from getCosts' own memory costs nothing. Over the cap, or on any
// failure, the check shows that the cost is unavailable.
const CHECK_FRESH_MS = 10 * 60_000;
const CHECK_CALLS_PER_DAY = 300;
const MOST_PER_REFRESH = 2 * (1 + 2 * TRADE_SIZES.length); // one price call and four quotes, each possibly retried: 10
const DAY_SECONDS = 26 * 3600;

export type SellImpact = { pct: number } | { unavailable: true };

const refreshing = new Map<string, Promise<LiveResult<Costs> | null | "capped">>();

/** Jupiter's sell price impact for `usd` of the token, in %: from quotes at most 10 minutes old, else a refresh. */
export async function sellImpact(mint: string, usd: number, allMints: string[]): Promise<SellImpact> {
  await connection(); // request-time data
  const impactOf = (c: Costs) => c.costs.find((x) => x.usd === usd)?.sellImpactPct; // undefined: older snapshot
  const kept = await peek<Costs>(costsKey(mint));
  if (kept && Date.now() - kept.fetchedAt <= CHECK_FRESH_MS) {
    const pct = impactOf(kept.value);
    if (typeof pct === "number") return { pct };
    if (pct === null) return { unavailable: true }; // quoted minutes ago and that quote failed: no retry yet
  }
  let pending = refreshing.get(mint);
  if (!pending) {
    pending = (async () => {
      const day = `jup-check-calls:${nyDate(Date.now())}`;
      const used = (await readShared<number>(day)) ?? 0;
      if (used + MOST_PER_REFRESH > CHECK_CALLS_PER_DAY) return "capped" as const;
      await writeShared(day, used + MOST_PER_REFRESH, DAY_SECONDS); // reserve the most this refresh can send
      const before = requests;
      try {
        return await getCosts(mint, allMints);
      } finally {
        // Keep what was actually sent (on this instance meanwhile, so token-page requests can count too: errs high).
        const sent = requests - before;
        const now = (await readShared<number>(day)) ?? 0;
        await writeShared(day, Math.max(0, now - MOST_PER_REFRESH + sent), DAY_SECONDS);
      }
    })().finally(() => refreshing.delete(mint));
    refreshing.set(mint, pending);
  }
  const result = await pending;
  const pct = result && result !== "capped" && !result.delayed ? impactOf(result.value) : undefined;
  return typeof pct === "number" ? { pct } : { unavailable: true };
}
