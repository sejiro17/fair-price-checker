import "server-only";
import { connection } from "next/server";
import { fetchJson, peek, report, resilient, UpstreamError, type LiveResult } from "@/lib/livefetch";

// "Cost to trade now · estimated by Jupiter": buy and sell quotes for $100 and $1,000 in USDC on Solana,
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

export type Cost = { usd: number; buyPct: number | null; sellPct: number | null };
export type Costs = { price: number; costs: Cost[] };

/** Where a token page keeps its last good quotes (lib/livefetch.ts). */
const costsKey = (mint: string) => `jup-costs:${mint}`;

function jupiterHeaders(): Record<string, string> {
  const key = process.env.JUPITER_API_KEY?.trim();
  return key ? { accept: "application/json", "x-api-key": key } : { accept: "application/json" };
}

const getJson = (path: string, params: Record<string, string>) =>
  fetchJson(`${BASE}${path}?${new URLSearchParams(params)}`, jupiterHeaders(), `Jupiter ${path}`);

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

async function quote(inputMint: string, outputMint: string, amount: bigint): Promise<bigint | null> {
  try {
    const q = (await getJson("/swap/v1/quote", { inputMint, outputMint, amount: amount.toString(), slippageBps: "50" })) as
      { outAmount?: string };
    return q.outAmount ? BigInt(q.outAmount) : null;
  } catch (err) {
    report("jupiter quote", err);
    return null;
  }
}

/**
 * Effective cost against Jupiter's current price, in %. Positive means it costs you.
 *   buy:  (USDC spent / tokens received) / price - 1
 *   sell: 1 - USDC received / (USD value of the tokens sold at the current price)
 * Quotes include DEX fees; they exclude slippage beyond the quote and Solana network fees.
 * Costs are only computed against a fresh price: if Jupiter's price is delayed or every quote fails, the whole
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
      const bought = results[2 * i];
      const received = results[2 * i + 1];
      const sellTokens = Math.round((usd / info.usdPrice) * Number(unit)) / Number(unit);
      const buyPct = bought ? (usd / (Number(bought) / Number(unit)) / info.usdPrice - 1) * 100 : null;
      const sellPct = received ? (1 - Number(received) / 10 ** USDC_DECIMALS / (sellTokens * info.usdPrice)) * 100 : null;
      return { usd, buyPct, sellPct };
    });
    if (costs.every((c) => c.buyPct === null && c.sellPct === null)) throw new UpstreamError("every Jupiter quote failed");
    return { price: info.usdPrice, costs };
  });
}

/**
 * Sell costs by stock symbol and trade size, for the homepage's Sunday check. Reads only the quotes the token pages
 * already fetched and kept (no call to Jupiter), and only those fetched within `maxAgeMs`; anything else is null.
 * Call after connection(): it depends on the time of the request.
 */
export async function recentSellCosts(
  assets: { symbol: string; mint: string }[], maxAgeMs: number,
): Promise<Record<string, Record<number, number | null> | null>> {
  const now = Date.now();
  const snaps = await Promise.all(assets.map((a) => peek<Costs>(costsKey(a.mint))));
  return Object.fromEntries(assets.map((a, i) => {
    const snap = snaps[i];
    const fresh = snap && now - snap.fetchedAt <= maxAgeMs;
    return [a.symbol, fresh ? Object.fromEntries(snap.value.costs.map((c) => [c.usd, c.sellPct])) : null];
  }));
}
