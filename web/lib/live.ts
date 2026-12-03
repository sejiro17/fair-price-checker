import "server-only";
import { connection } from "next/server";
import { cache } from "react";
import { getClose, getPrices } from "@/lib/coingecko";
import { ASSETS, type Asset } from "@/lib/content";
import { marketState, type MarketState } from "@/lib/market";

/** closeAt: the official close this asset's change is measured from (today the same for every asset). */
export type LiveAsset = Asset & { price: number | null; close: number | null; change: number | null; closeAt: number };
/** pricesOk: some prices to show (live or last good). delayedAt: when the shown prices were fetched, if they are a
 * fallback after a failed update (null when live). */
export type Live = { state: MarketState; now: number; assets: LiveAsset[]; pricesOk: boolean; delayedAt: number | null };

/**
 * Request-time data: market status plus live price and last-close price for every asset, fetched in parallel.
 * Wrapped in React.cache so the hero and the list share one load per request.
 */
export const getLive = cache(async (only?: Asset[]): Promise<Live> => {
  await connection(); // everything below runs per request, never at build time
  const now = Date.now();
  const state = marketState(now);
  const list = only ?? ASSETS;
  const [prices, closes] = await Promise.all([
    getPrices(ASSETS.map((a) => a.coinId)), // always one call for all assets, so the cache is shared
    Promise.all(list.map((a) => getClose(a.coinId, state.lastClose))),
  ]);
  const assets = list.map((a, i) => {
    const price = prices?.value.prices[a.coinId] ?? null;
    const close = closes[i];
    return { ...a, price, close, change: price !== null && close ? price / close - 1 : null, closeAt: state.lastClose };
  });
  return { state, now, assets, pricesOk: prices !== null, delayedAt: prices?.delayed ? prices.fetchedAt : null };
});
