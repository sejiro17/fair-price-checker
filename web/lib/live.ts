import "server-only";
import { connection } from "next/server";
import { getClose, getPrices } from "@/lib/coingecko";
import { ASSETS, type Asset } from "@/lib/content";
import { marketState, type MarketState } from "@/lib/market";

export type LiveAsset = Asset & { price: number | null; close: number | null; change: number | null };
export type Live = { state: MarketState; now: number; assets: LiveAsset[]; pricesOk: boolean; fetchedAt: number | null };

/** Request-time data: market status plus live price and last-close price for every asset, fetched in parallel. */
export async function getLive(only?: Asset[]): Promise<Live> {
  await connection(); // everything below runs per request, never at build time
  const now = Date.now();
  const state = marketState(now);
  const list = only ?? ASSETS;
  const [prices, closes] = await Promise.all([
    getPrices(ASSETS.map((a) => a.coinId)), // always one call for all assets, so the cache is shared
    Promise.all(list.map((a) => getClose(a.coinId, state.lastClose))),
  ]);
  const assets = list.map((a, i) => {
    const price = prices?.prices[a.coinId] ?? null;
    const close = closes[i];
    return { ...a, price, close, change: price !== null && close ? price / close - 1 : null };
  });
  return { state, now, assets, pricesOk: prices !== null, fetchedAt: prices?.fetchedAt ?? null };
}
