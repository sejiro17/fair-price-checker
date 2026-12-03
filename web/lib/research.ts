import "server-only";
import weekendsJson from "@/data/weekends.json";
import type { Point } from "@/components/charts";
import { ASSETS } from "@/lib/content";

// Historical research data (frozen results, exported by scripts/export_site_data.py). Percentages only, never prices.
// Server only, so the per-weekend data is rendered into the page rather than shipped as a client bundle.

type MoveRows = { period: string; unit: string; rows: Record<string, [string, number, number][]> };
const WEEKENDS = weekendsJson as unknown as MoveRows; // rows are [date, m %, g %], shaped by the export script

export const RESEARCH_PERIOD = WEEKENDS.period;

/** Saturday of the last weekend in the research (later weekends are not part of it). */
export const RESEARCH_LAST_SATURDAY = Object.values(WEEKENDS.rows).flat().reduce((max, [d]) => (d > max ? d : max), "");

/** Every included stock-weekend (14 stocks, ETFs left out), for the scatter. */
export function stockWeekendPoints(): Point[] {
  const stocks = new Set(ASSETS.filter((a) => a.type === "stock").map((a) => a.symbol));
  return Object.entries(WEEKENDS.rows)
    .filter(([sym]) => stocks.has(sym))
    .flatMap(([symbol, rows]) => rows.map(([date, m, g]) => ({ symbol, date, m, g })));
}

/**
 * Notes on weekends with a move above 15% that appear on stock pages (data_check_nov2026.md, decided 3 Dec 2026).
 * Keyed by token, then by the weekend's Saturday. A note shows only when that weekend is in the table shown.
 */
export const WEEKEND_NOTES: Record<string, Record<string, string>> = {
  NVDAx: { "2026-11-21": "Real move, verified against official NVDA prices." },
  AMDx: { "2026-05-09": "Thin trading: the weekend price came from very few trades in a new pool." },
};

/** One token's included weekends, most recent first. */
export function pastWeekends(symbol: string, limit = 20): [string, number, number][] {
  return [...(WEEKENDS.rows[symbol] ?? [])].reverse().slice(0, limit);
}
