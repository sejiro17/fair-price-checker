import "server-only";
import { connection } from "next/server";

// "Cost to trade now · estimated by Jupiter": buy and sell quotes for $100 and $1,000 in USDC on Solana,
// from Jupiter's free keyless API (same approach as scripts/quote_check.py). Server-side, cached 60 seconds.
// Endpoints checked on 2 Dec 2026 against developers.jup.ag: Price API v3 (`ids`, returns usdPrice and decimals)
// and the swap v1 quote endpoint (inputMint, outputMint, amount, slippageBps; returns outAmount).
// The API key, if set, comes from the JUPITER_API_KEY environment variable (server only, sent in the x-api-key
// header, never logged). Without it the keyless limit applies: 30 requests per minute in total, so prices are
// fetched in one batch for all tokens.

const BASE = "https://api.jup.ag";
const USDC = "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v";
const USDC_DECIMALS = 6;
const TTL = 60_000;
const FAIL_TTL = 15_000;
export const TRADE_SIZES = [100, 1_000] as const;

export type Cost = { usd: number; buyPct: number | null; sellPct: number | null };
export type Costs = { price: number; costs: Cost[]; fetchedAt: number };

function jupiterHeaders(): Record<string, string> {
  const key = process.env.JUPITER_API_KEY?.trim();
  return key ? { accept: "application/json", "x-api-key": key } : { accept: "application/json" };
}

async function getJson(path: string, params: Record<string, string>): Promise<unknown> {
  const res = await fetch(`${BASE}${path}?${new URLSearchParams(params)}`, {
    headers: jupiterHeaders(), cache: "no-store", signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) throw new Error(`Jupiter ${path} returned ${res.status}`);
  return res.json();
}

type PriceInfo = { usdPrice: number; decimals: number };
let priceCache: { at: number; key: string; value: Record<string, PriceInfo> | null; pending?: Promise<Record<string, PriceInfo> | null> } =
  { at: 0, key: "", value: null };

/** Current Jupiter prices and decimals for all mints in one call (cached 60 s). */
async function getPrices(mints: string[]): Promise<Record<string, PriceInfo> | null> {
  const key = mints.join(",");
  const fresh = Date.now() - priceCache.at < (priceCache.value ? TTL : FAIL_TTL);
  if (priceCache.key === key && fresh && !priceCache.pending) return priceCache.value;
  if (priceCache.key === key && priceCache.pending) return priceCache.pending;
  const pending = (async () => {
    try {
      const data = (await getJson("/price/v3", { ids: key })) as Record<string, Partial<PriceInfo>>;
      const out: Record<string, PriceInfo> = {};
      for (const [mint, v] of Object.entries(data)) {
        if (typeof v?.usdPrice === "number" && typeof v?.decimals === "number") out[mint] = { usdPrice: v.usdPrice, decimals: v.decimals };
      }
      return out;
    } catch (err) {
      console.error(`[jupiter price] ${(err as Error).message}`);
      return null;
    }
  })();
  priceCache = { ...priceCache, key, pending };
  const value = await pending;
  priceCache = { at: Date.now(), key, value };
  return value;
}

async function quote(inputMint: string, outputMint: string, amount: bigint): Promise<bigint | null> {
  try {
    const q = (await getJson("/swap/v1/quote", { inputMint, outputMint, amount: amount.toString(), slippageBps: "50" })) as
      { outAmount?: string };
    return q.outAmount ? BigInt(q.outAmount) : null;
  } catch (err) {
    console.error(`[jupiter quote] ${(err as Error).message}`);
    return null;
  }
}

const costCache = new Map<string, { at: number; value: Costs | null; pending?: Promise<Costs | null> }>();

/**
 * Effective cost against Jupiter's current price, in %. Positive means it costs you.
 *   buy:  (USDC spent / tokens received) / price - 1
 *   sell: 1 - USDC received / (USD value of the tokens sold at the current price)
 * Quotes include DEX fees; they exclude slippage beyond the quote and Solana network fees.
 */
export async function getCosts(mint: string, allMints: string[]): Promise<Costs | null> {
  await connection(); // request-time data: never run while prerendering
  const hit = costCache.get(mint);
  if (hit?.pending) return hit.pending;
  if (hit && Date.now() - hit.at < (hit.value ? TTL : FAIL_TTL)) return hit.value;
  const pending = (async () => {
    const prices = await getPrices(allMints);
    const info = prices?.[mint];
    if (!info) return null;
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
    if (costs.every((c) => c.buyPct === null && c.sellPct === null)) return null;
    return { price: info.usdPrice, costs, fetchedAt: Date.now() };
  })();
  costCache.set(mint, { at: Date.now(), value: null, pending });
  const value = await pending;
  costCache.set(mint, { at: Date.now(), value });
  return value;
}
