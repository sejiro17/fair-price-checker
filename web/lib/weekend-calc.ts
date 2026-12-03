// Last weekend, measured exactly as in analysis_plan.md: F, W, M, m = W/F − 1 and g = M/F − 1, with the same market
// calendar (holidays, early closes, New York daylight saving), the same "exact hour only" price rule, and the same
// spike and burn-in exclusions as scripts/build_clean.py and scripts/weekend_analysis.py.
// Pure functions, no fetching: the check against results/weekend_panel.csv runs this same code outside Next.js.

import { addDays, CALENDAR_YEARS, EARLY_CLOSES, isTradingDay, nyToUtc, weekday } from "./market";

const HOUR = 3_600_000;
const DAY = 86_400_000;

// Cleaning rules, as in scripts/build_clean.py.
const SPIKE_LIMIT = 0.15; // distance from the surrounding median that counts as a spike
const SPIKE_RETURN = 0.05; // "reversed" means back within this distance of the surrounding median
const SPIKE_MIN_NEIGHBOURS = 2; // of the 6 surrounding hours
const BURN_IN = 14 * DAY; // left out after launch and after long data gaps
const RESTART_GAP = 7 * DAY; // a gap longer than this starts a new burn-in

/** Primary 1: the share still there is only measured for weekend moves of 0.5% or more. */
export const SHARE_MIN = 0.005;
/** Hours fetched before F: a gap that puts F, W or M in burn-in starts at most 21 days before F. */
export const LOOKBACK = 22 * DAY;
/** Hours needed after M: the spike rule looks up to 3 hours past it. */
export const LOOKAHEAD = 3 * HOUR;

export type WeekendTimes = {
  saturday: string; // the weekend's Saturday (YYYY-MM-DD), as in the research
  F: number; W: number; M: number; // UTC instants, ms
  fDate: string; mDate: string; // New York dates of the close and of the Monday (or next trading day)
  earlyClose: boolean; longWeekend: boolean;
};

/** F, W and M for the weekend starting on this Saturday. Null outside the years the calendar covers. */
export function weekendTimes(saturday: string): WeekendTimes | null {
  let before = addDays(saturday, -1);
  while (!isTradingDay(before)) before = addDays(before, -1); // a Friday holiday uses Thursday's close
  let after = addDays(saturday, 2);
  while (!isTradingDay(after)) after = addDays(after, 1); // a Monday holiday uses the next trading day
  if (![before, after].every((d) => CALENDAR_YEARS.includes(+d.slice(0, 4)))) return null;
  const earlyClose = EARLY_CLOSES.has(before);
  return {
    saturday,
    F: nyToUtc(before, earlyClose ? 13 : 16),
    W: Date.parse(`${addDays(saturday, 1)}T20:00:00Z`), // Sunday 20:00 UTC
    M: nyToUtc(after, 10), // 30 minutes after the 09:30 open
    fDate: before, mDate: after, earlyClose,
    longWeekend: before !== addDays(saturday, -1) || after !== addDays(saturday, 2),
  };
}

/** Saturdays of the most recent weekends whose Monday point and the 3 hours after it are due, newest first. */
export function recentSaturdays(now: number, count = 2): string[] {
  let sat = new Date(now).toISOString().slice(0, 10);
  while (weekday(sat) !== 6) sat = addDays(sat, -1);
  const out: string[] = [];
  for (let i = 0; i < 4 && out.length < count; i++, sat = addDays(sat, -7)) {
    const t = weekendTimes(sat);
    if (t && t.M + LOOKAHEAD <= now) out.push(sat);
  }
  return out;
}

/** The window to fetch for one weekend: from LOOKBACK before F to 3 hours after M. */
export function fetchWindow(t: WeekendTimes) {
  return { from: t.F - LOOKBACK, to: t.M + LOOKAHEAD };
}

/** Hourly points stamped exactly on the hour (others are dropped, as in the research), first copy of each hour kept. */
export function hourly(points: [number, number][]): Map<number, number> {
  const out = new Map<number, number>();
  for (const [t, p] of points) if (t % HOUR === 0 && !out.has(t)) out.set(t, p);
  return out;
}

/** The research's "published" test: the points the spike rule needs after M are out, or a day has passed since M. */
export function published(prices: Map<number, number>, t: WeekendTimes, now: number): boolean {
  if (now >= t.M + DAY) return true;
  for (const ts of prices.keys()) if (ts >= t.M + LOOKAHEAD) return true;
  return false;
}

const median = (xs: number[]) => {
  const s = [...xs].sort((a, b) => a - b), n = s.length;
  return n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2;
};

/** build_clean.py flag_spikes: more than 15% from the median of the 3 hours either side, and back within 5% of it in one of the next 2 hours. */
function isSpike(prices: Map<number, number>, ts: number): boolean {
  const v = prices.get(ts);
  if (v === undefined) return false;
  const around = [3, 2, 1, -1, -2, -3].map((k) => prices.get(ts - k * HOUR)).filter((x): x is number => x !== undefined);
  if (around.length < SPIKE_MIN_NEIGHBOURS) return false; // not judged
  const med = median(around);
  const back = [1, 2].some((k) => {
    const next = prices.get(ts + k * HOUR);
    return next !== undefined && Math.abs(next / med - 1) <= SPIKE_RETURN;
  });
  return Math.abs(v / med - 1) > SPIKE_LIMIT && back;
}

/**
 * build_clean.py burn-in: the 14 days after the first point that follows a gap longer than 7 days. Points before the
 * window are unknown, so a first point more than 7 days after the window start counts as following such a gap
 * (with a 22-day window, any start that could reach F, W or M is seen this way).
 */
function inBurnIn(prices: Map<number, number>, windowStart: number, ts: number): boolean {
  let prev = windowStart;
  for (const t of [...prices.keys()].sort((a, b) => a - b)) {
    if (t > ts) break;
    if (t - prev > RESTART_GAP && ts < t + BURN_IN) return true;
    prev = t;
  }
  return false;
}

/** m and g as fractions, or null with the research's exclusion reason ("F missing; M spike", ...). */
export type StockWeekend = { m: number | null; g: number | null; reason: string | null };

export function stockWeekend(prices: Map<number, number>, t: WeekendTimes, windowStart: number): StockWeekend {
  const reasons: string[] = [];
  const at: Record<string, number> = {};
  for (const key of ["F", "W", "M"] as const) {
    const price = prices.get(t[key]);
    if (price === undefined) reasons.push(`${key} missing`);
    else if (isSpike(prices, t[key])) reasons.push(`${key} spike`);
    else if (inBurnIn(prices, windowStart, t[key])) reasons.push(`${key} in burn-in`);
    else at[key] = price;
  }
  if (reasons.length) return { m: null, g: null, reason: reasons.join("; ") };
  return { m: at.W / at.F - 1, g: at.M / at.F - 1, reason: null };
}

/** Primary 1's share still there (g / m), for moves of 0.5% or more; null for smaller moves or missing data. */
export function shareKept(row: Pick<StockWeekend, "m" | "g">): number | null {
  if (row.m === null || row.g === null || Math.abs(row.m) < SHARE_MIN) return null;
  return row.g / row.m;
}
