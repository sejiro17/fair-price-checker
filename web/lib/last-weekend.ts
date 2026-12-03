import "server-only";
import { connection } from "next/server";
import { cache } from "react";
import { getHourlyRange } from "@/lib/coingecko";
import { ASSETS, type Asset } from "@/lib/content";
import { readShared, report, writeShared } from "@/lib/livefetch";
import { RESEARCH_LAST_SATURDAY } from "@/lib/research";
import {
  fetchWindow, hourly, published, recentSaturdays, stockWeekend, weekendTimes, type StockWeekend, type WeekendTimes,
} from "@/lib/weekend-calc";

// Last weekend on the Finding page: the 14 stocks' weekend move (m) and move at Monday's open + 30 min (g), measured
// with the research's own rules (lib/weekend-calc.ts). One CoinGecko call per stock per weekend.
//
// A weekend counts as completed once its Monday point, and the 3 hours after it that the spike rule needs, are
// published. Until then the previous completed weekend is shown. One stock is asked first; the other 13 are asked
// only once its data is out. Each stock's result (percentages only, no prices) never changes once known, so it is kept
// for 3 weeks in the shared Runtime Cache, and each instance keeps the completed weekend in memory.

const KEEP_SECONDS = 21 * 24 * 3600;
const RECHECK_MS = 10 * 60_000; // per instance: a weekend not complete yet is looked at again after 10 minutes
const STOCKS = ASSETS.filter((a) => a.type === "stock");

/** m and g as fractions; both null when data is missing or excluded ("—" on the page). */
export type LastWeekendRow = StockWeekend & { asset: Asset };
export type LastWeekend = { times: WeekendTimes; rows: LastWeekendRow[]; inResearch: boolean };

type Loaded = { row: StockWeekend | null; out: boolean | null }; // out: Monday's data published (null: unknown)

async function loadStock(asset: Asset, t: WeekendTimes, now: number): Promise<Loaded> {
  const key = `last-weekend:v1:${t.saturday}:${asset.coinId}`;
  const kept = await readShared<StockWeekend>(key);
  if (kept) return { row: kept, out: true };
  const w = fetchWindow(t);
  try {
    const prices = hourly(await getHourlyRange(asset.coinId, w.from, w.to));
    if (!published(prices, t, now)) return { row: null, out: false };
    const row = stockWeekend(prices, t, w.from);
    await writeShared(key, row, KEEP_SECONDS);
    return { row, out: true };
  } catch (err) {
    report(`last weekend ${asset.symbol}`, err);
    return { row: null, out: null };
  }
}

/** The weekend's rows, or null if it is not completed yet (or the first stock could not be checked). */
async function loadWeekend(saturday: string, now: number): Promise<LastWeekend | null> {
  const t = weekendTimes(saturday);
  if (!t) return null;
  const first = await loadStock(STOCKS[0], t, now);
  if (first.out !== true) return null;
  const rest = await Promise.all(STOCKS.slice(1).map((a) => loadStock(a, t, now)));
  const rows = [first, ...rest].map((x, i) => ({ asset: STOCKS[i], ...(x.row ?? { m: null, g: null, reason: null }) }));
  return { times: t, rows, inResearch: saturday <= RESEARCH_LAST_SATURDAY };
}

/** A weekend is complete when every stock has a final result (a value or a research exclusion). */
const complete = (w: LastWeekend | null) => w !== null && w.rows.every((r) => r.m !== null || r.reason !== null);

const memo = new Map<string, { at: number; value: LastWeekend | null; pending?: Promise<LastWeekend | null> }>();

async function weekend(saturday: string, now: number): Promise<LastWeekend | null> {
  const hit = memo.get(saturday);
  if (hit?.pending) return hit.pending;
  if (hit && (complete(hit.value) || now - hit.at < RECHECK_MS)) return hit.value;
  const pending = loadWeekend(saturday, now);
  memo.set(saturday, { at: hit?.at ?? 0, value: hit?.value ?? null, pending });
  const value = await pending;
  memo.set(saturday, { at: Date.now(), value });
  return value;
}

/**
 * The most recent completed weekend, or the one before it while the newest is not out yet. Null only if neither can
 * be loaded. Request-time data, shared by the section and the scatter within one request.
 */
export const getLastWeekend = cache(async (): Promise<LastWeekend | null> => {
  await connection();
  const now = Date.now();
  for (const saturday of recentSaturdays(now)) {
    const w = await weekend(saturday, now);
    if (w) return w;
  }
  return null;
});
