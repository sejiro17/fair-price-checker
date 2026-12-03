// US market calendar and status, in New York time. Pure functions: safe on the server and in the browser.
// 2026 dates are the analysis calendar (analysis_plan.md). 2027 dates were checked against the NYSE
// holidays page (nyse.com/markets/hours-calendars) on 2 Dec 2026.

export type Status = "open" | "weeknight" | "weekend" | "holiday";

const NY = "America/New_York";

export const HOLIDAYS = new Set([
  // 2026
  "2026-01-01", "2026-01-19", "2026-02-16", "2026-04-03", "2026-05-25", "2026-06-19",
  "2026-07-03", "2026-09-07", "2026-11-26", "2026-12-25",
  // 2027
  "2027-01-01", "2027-01-18", "2027-02-15", "2027-03-26", "2027-05-31", "2027-06-18",
  "2027-07-05", "2027-09-06", "2027-11-25", "2027-12-24",
]);
export const EARLY_CLOSES = new Set(["2026-11-27", "2026-12-24", "2027-11-26"]); // close at 13:00

export const CALENDAR_YEARS = [2026, 2027];

const DAY = 86_400_000;
const parts = new Intl.DateTimeFormat("en-US", {
  timeZone: NY, year: "numeric", month: "2-digit", day: "2-digit",
  hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23",
});

function nyParts(ms: number) {
  const p = Object.fromEntries(parts.formatToParts(new Date(ms)).map((x) => [x.type, x.value]));
  return { y: +p.year, m: +p.month, d: +p.day, h: +p.hour, min: +p.minute, s: +p.second };
}

/** The UTC instant for a New York wall-clock time (handles daylight saving). */
export function nyToUtc(date: string, hour: number, minute = 0): number {
  const [y, m, d] = date.split("-").map(Number);
  const guess = Date.UTC(y, m - 1, d, hour, minute);
  let t = guess;
  for (let i = 0; i < 2; i++) {
    const p = nyParts(t);
    const asUtc = Date.UTC(p.y, p.m - 1, p.d, p.h, p.min, p.s);
    t = guess - (asUtc - t);
  }
  return t;
}

/** New York calendar date (YYYY-MM-DD) of an instant. */
export function nyDate(ms: number): string {
  const p = nyParts(ms);
  return `${p.y}-${String(p.m).padStart(2, "0")}-${String(p.d).padStart(2, "0")}`;
}

export function addDays(date: string, n: number): string {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d) + n * DAY).toISOString().slice(0, 10);
}

export function weekday(date: string): number {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay(); // 0 = Sunday
}

export function isTradingDay(date: string): boolean {
  const w = weekday(date);
  return w >= 1 && w <= 5 && !HOLIDAYS.has(date);
}

function session(date: string) {
  return { open: nyToUtc(date, 9, 30), close: nyToUtc(date, EARLY_CLOSES.has(date) ? 13 : 16) };
}

export type MarketState = {
  status: Status;
  lastClose: number; // the last official close before now (same rule as F)
  nextChange: number; // next close if open, otherwise next open
  inCalendar: boolean; // false outside the years the calendar covers
};

export function marketState(now: number): MarketState {
  const today = nyDate(now);
  const inCalendar = CALENDAR_YEARS.includes(+today.slice(0, 4));

  let lastClose = 0;
  for (let d = today, i = 0; i < 15; d = addDays(d, -1), i++) {
    if (isTradingDay(d) && session(d).close <= now) { lastClose = session(d).close; break; }
  }
  if (isTradingDay(today)) {
    const s = session(today);
    if (now >= s.open && now < s.close) return { status: "open", lastClose, nextChange: s.close, inCalendar };
  }
  let nextOpen = 0;
  let openDate = today;
  for (let d = today, i = 0; i < 15; d = addDays(d, 1), i++) {
    if (isTradingDay(d) && session(d).open > now) { nextOpen = session(d).open; openDate = d; break; }
  }
  // Classify the closed stretch between the last close and the next open.
  const closeDate = nyDate(lastClose);
  let hasSaturday = false;
  for (let d = addDays(closeDate, 1); d < openDate; d = addDays(d, 1)) if (weekday(d) === 6) hasSaturday = true;
  const status: Status = hasSaturday ? "weekend" : openDate > addDays(closeDate, 1) ? "holiday" : "weeknight";
  return { status, lastClose, nextChange: nextOpen, inCalendar };
}

export function formatCountdown(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 60_000));
  const d = Math.floor(total / 1440), h = Math.floor((total % 1440) / 60), m = total % 60;
  return d > 0 ? `${d}d ${h}h ${m}m` : h > 0 ? `${h}h ${m}m` : `${m}m`;
}

/** e.g. "Fri 4 Dec, 16:00 New York". */
export function formatClose(ms: number): string {
  const day = new Intl.DateTimeFormat("en-GB", { timeZone: NY, weekday: "short", day: "numeric", month: "short" })
    .format(new Date(ms));
  const time = new Intl.DateTimeFormat("en-GB", { timeZone: NY, hour: "2-digit", minute: "2-digit", hourCycle: "h23" })
    .format(new Date(ms));
  return `${day}, ${time} New York`;
}
