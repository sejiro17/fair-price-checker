import "server-only";
import weekendsJson from "@/data/weekends.json";
import type { Point } from "@/components/charts";
import { ASSETS } from "@/lib/content";

// Historical research data (frozen results, exported by scripts/export_site_data.py). Percentages only, never prices.
// Server only, so the per-weekend data is rendered into the page rather than shipped as a client bundle.

type MoveRows = { period: string; unit: string; rows: Record<string, [string, number, number][]> };
const WEEKENDS = weekendsJson as unknown as MoveRows; // rows are [date, m %, g %], shaped by the export script

export const RESEARCH_PERIOD = WEEKENDS.period;

/** Every included stock-weekend (14 stocks, ETFs left out), for the scatter. */
export function stockWeekendPoints(): Point[] {
  const stocks = new Set(ASSETS.filter((a) => a.type === "stock").map((a) => a.symbol));
  return Object.entries(WEEKENDS.rows)
    .filter(([sym]) => stocks.has(sym))
    .flatMap(([symbol, rows]) => rows.map(([date, m, g]) => ({ symbol, date, m, g })));
}

/** One token's included weekends, most recent first. */
export function pastWeekends(symbol: string, limit = 20): [string, number, number][] {
  return [...(WEEKENDS.rows[symbol] ?? [])].reverse().slice(0, limit);
}
