import assetsJson from "@/data/assets.json";
import findingsJson from "@/data/findings.json";
import type { Status } from "@/lib/market";

// Every finding sentence and number comes from web/data/*.json, exported by scripts/export_site_data.py
// from the frozen results. The export checks each sentence appears word for word in findings_summary.md.

export type Asset = { coinId: string; symbol: string; ticker: string; name: string; type: "stock" | "etf"; mint: string };
export type Result = { estimate: number; ci_low: number; ci_high: number; n: number; periods: number; unit: string };

export const ASSETS = assetsJson as Asset[];
export const FINDINGS = findingsJson as typeof findingsJson & {
  weekend_drop: Result; weekend_rally: Result; weekend_fade: Result; weeknight_fade: Result;
};
export const LINES = FINDINGS.lines;

/**
 * The seller figure behind the homepage's Sunday check and the About page: the same result as the finding card
 * (weekend_drop, Primary 2), plus the move size it applies to. Checked when this module loads, so the build fails if the export lacks it.
 */
export const SELLER = (() => {
  const data = FINDINGS as unknown as Record<string, unknown>;
  const r = data.weekend_drop as Partial<Result> | undefined;
  const isNum = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);
  if (!r || !isNum(r.estimate) || !isNum(r.ci_low) || !isNum(r.ci_high) || !isNum(r.n) || !isNum(r.periods) || !isNum(data.threshold)) {
    throw new Error("web/data/findings.json lacks weekend_drop (estimate, ci_low, ci_high, n, periods) or threshold: the Sunday check and About page need them");
  }
  return { estimate: r.estimate, ci_low: r.ci_low, ci_high: r.ci_high, n: r.n, periods: r.periods, threshold: data.threshold };
})();

/** Weekend vs weekday pool volume, from liquidity_check.md (5 xStocks pools). */
export const WEEKEND_VOLUME = FINDINGS.weekend_volume as {
  ratios: Record<string, number>; low: number; high: number; measure: string; window_end: string; source: string;
};

const USDC_MINT = "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v";

/**
 * Link formats. Explorer: route checked in the official explorer source. Jupiter swap page: the format was opened by hand
 * on 2 Dec 2026 and showed USDC -> TSLAx (sell = USDC mint, buy = token mint); the link now sells the token for USDC,
 * so the two mints are swapped (sell = token mint, buy = USDC mint).
 */
export const LINKS = {
  explorer: (mint: string) => `https://explorer.solana.com/address/${mint}`,
  jupiterSwap: (mint: string) => `https://jup.ag/swap?sell=${mint}&buy=${USDC_MINT}`,
};

export const ATTRIBUTION = {
  coingecko: "https://www.coingecko.com?utm_source=lightout&utm_medium=referral",
  geckoterminal: "https://www.geckoterminal.com?utm_source=lightout&utm_medium=referral",
};

/** Status headlines. Claim-free, so they need no backing; see the note in the README. */
export const HEADLINES: Record<Status, string> = {
  open: "Wall Street is open.",
  weeknight: "Wall Street has closed for the night.",
  weekend: "Wall Street’s lights are out.",
  holiday: "Wall Street is closed for a holiday.",
};

/** The context line under each headline, word for word from findings_summary.md. Null: no historical line. */
export const STATUS_LINES: Record<Status, string | null> = {
  open: LINES.status_open,
  weeknight: LINES.status_weeknight,
  weekend: null, // weekend lines are per stock, on each card
  holiday: null,
};

export const STATUS_LABEL: Record<Status, string> = {
  open: "Market open", weeknight: "Weeknight", weekend: "Weekend", holiday: "Market holiday",
};

export type WeekendLine = { text: string; detail: string | null; kind: "drop" | "rally" | "small" };

const pct = (x: number, dp = 2) => `${(x * 100).toFixed(dp).replace("-", "−")}%`;

/** Range and sample for a Primary 2 result, as the app rule requires next to the line. */
export function resultDetail(r: Result) {
  return `Average ${pct(r.estimate)} (95% range ${pct(r.ci_low)} to ${pct(r.ci_high)}) · ${r.n} stock-weekends, ${r.periods} weekends · ${FINDINGS.period}`;
}

/** The headline number, rounded as in findings_summary.md ("about 1.2%"). */
export const DROP_NUMBER = `${(SELLER.estimate * 100).toFixed(1)}%`;

/** The live weekend line for a stock, from its move since the last official close. Never for ETFs. */
export function weekendLine(asset: Asset, change: number | null): WeekendLine | null {
  if (asset.type !== "stock" || change === null) return null;
  const t = FINDINGS.threshold;
  if (change <= -t) {
    const r = FINDINGS.weekend_drop;
    return { kind: "drop", text: LINES.weekend_drop,
      detail: resultDetail(r) };
  }
  if (change >= t) {
    const r = FINDINGS.weekend_rally;
    return { kind: "rally", text: LINES.weekend_rally,
      detail: resultDetail(r) };
  }
  return { kind: "small", text: LINES.weekend_small, detail: null };
}

export function findAsset(symbol: string): Asset | undefined {
  const s = symbol.toLowerCase();
  return ASSETS.find((a) => a.symbol.toLowerCase() === s);
}
