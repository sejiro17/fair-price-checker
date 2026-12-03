import { Suspense } from "react";
import { ATTRIBUTION, FINDINGS } from "@/lib/content";
import { getLastWeekend, type LastWeekend } from "@/lib/last-weekend";
import { addDays, formatClose } from "@/lib/market";
import { shareKept } from "@/lib/weekend-calc";

// "Last weekend: how it played out" on the Finding page. The most recent completed weekend, measured with the
// research's rules (lib/weekend-calc.ts, checked against results/weekend_panel.csv), and shown as context only: it is
// not part of the research unless it falls inside the research period, and the page says which.

const signed = (x: number, dp = 2) => {
  const r = Number(x.toFixed(dp));
  return `${r > 0 ? "+" : r < 0 ? "−" : ""}${Math.abs(r).toFixed(dp)}`;
};
const num = (x: number) => `${x < 0 ? "−" : ""}${Math.abs(x).toFixed(2)}`;
const tone = (x: number) => (Number(x.toFixed(2)) > 0 ? "text-up" : Number(x.toFixed(2)) < 0 ? "text-coral" : "text-muted");
const median = (xs: number[]) => {
  const s = [...xs].sort((a, b) => a - b), n = s.length;
  return n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2;
};
const day = (ms: number, timeZone: string) =>
  new Intl.DateTimeFormat("en-GB", { timeZone, weekday: "short", day: "numeric", month: "short" }).format(new Date(ms));
const year = (ms: number) => new Intl.DateTimeFormat("en-GB", { timeZone: "America/New_York", year: "numeric" }).format(new Date(ms));

/** Legend and tooltip label for the scatter's rings. */
export function ringLabel(w: LastWeekend) {
  return w.inResearch ? "last weekend (also the research's last weekend)" : "last weekend (not part of the research)";
}

/** "Fri 27 Nov to Mon 30 Nov 2026" */
export function weekendSpan(w: LastWeekend) {
  return `${day(w.times.F, "America/New_York")} to ${day(w.times.M, "America/New_York")} ${year(w.times.M)}`;
}

export function LastWeekendSection() {
  return (
    <section id="last-weekend" aria-labelledby="last-weekend-title"
      className="mt-16 scroll-mt-6 rounded-2xl border border-line bg-[#0c0c0c] p-5 sm:p-8 md:mt-24">
      <h2 id="last-weekend-title" className="font-serif text-[1.9rem] leading-[1.1] sm:text-4xl">Last weekend: how it played out</h2>
      <Suspense fallback={<div className="mt-5 h-[34rem]" aria-busy="true" />}>
        <LastWeekendBody />
      </Suspense>
    </section>
  );
}

async function LastWeekendBody() {
  const w = await getLastWeekend();
  if (!w) {
    return (
      <p role="status" className="mt-5 font-mono text-xs text-muted">
        Last weekend&rsquo;s prices are unavailable right now. They will appear here as soon as the source responds.
      </p>
    );
  }
  const t = w.times;
  const rows = w.rows
    .map((r) => ({ ...r, share: shareKept(r) }))
    .sort((a, b) => (a.m === null ? 1 : b.m === null ? -1 : Math.abs(b.m) - Math.abs(a.m)));
  const shares = rows.flatMap((r) => (r.share === null ? [] : [r.share]));
  const research = FINDINGS.weekend_fade;
  const points = [
    { label: "Friday close", value: `${formatClose(t.F)}${t.earlyClose ? " (early close)" : ""}${t.fDate < addDays(t.saturday, -1) ? " (Friday was a holiday)" : ""}` },
    { label: "Weekend price", value: `${day(t.W, "UTC")}, 20:00 UTC` },
    { label: "Monday open + 30 min", value: `${formatClose(t.M)}${t.mDate > addDays(t.saturday, 2) ? " (Monday was a holiday)" : ""}` },
  ];

  return (
    <>
      <p className="mt-3 font-mono text-[11px] uppercase tracking-[0.14em] text-muted">
        {weekendSpan(w)} &middot; 14 stocks &middot; {w.inResearch ? "also the research’s last weekend" : "not part of the research"}
      </p>

      <dl className="mt-5 grid gap-3 border-y border-line py-4 sm:grid-cols-3 sm:gap-4">
        {points.map((p) => (
          <div key={p.label}>
            <dt className="font-mono text-[10.5px] uppercase tracking-[0.12em] text-muted">{p.label}</dt>
            <dd className="tabular mt-1 font-mono text-[12px] text-fg">{p.value}</dd>
          </div>
        ))}
      </dl>

      <p className="mt-5 max-w-2xl text-[16px] leading-relaxed text-fg/90">
        {shares.length === 0
          ? "No stock moved 0.5% or more over the weekend, so there is no share of the move to compare."
          : <>Of the {shares.length} {shares.length === 1 ? "stock" : "stocks"} that moved 0.5% or more, the median share of the weekend
              move still there 30 minutes after Monday&rsquo;s open was <span className="tabular font-mono">{num(median(shares))}</span>.
              In the research it was <span className="tabular font-mono">{num(research.estimate)}</span>.</>}
      </p>

      <table className="mt-5 w-full font-mono text-[11.5px]">
        <thead>
          <tr className="border-b border-line text-left align-bottom text-[10.5px] uppercase tracking-[0.12em] text-muted">
            <th className="py-2.5 pr-3 font-normal">Stock</th>
            <th className="py-2.5 pr-3 text-right font-normal">Weekend move</th>
            <th className="py-2.5 pr-3 text-right font-normal">At Monday open +30&nbsp;min</th>
            <th className="py-2.5 text-right font-normal">Share still there</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => {
            const faint = r.m !== null && r.share === null;
            return (
              <tr key={r.asset.coinId} className={`border-b border-line last:border-b-0 ${faint ? "opacity-50" : ""}`}>
                <td className="py-2 pr-3 text-fg">{r.asset.symbol}</td>
                <td className={`tabular py-2 pr-3 text-right ${r.m === null ? "text-muted" : tone(100 * r.m)}`}>{r.m === null ? "—" : `${signed(100 * r.m)}%`}</td>
                <td className={`tabular py-2 pr-3 text-right ${r.g === null ? "text-muted" : tone(100 * r.g)}`}>{r.g === null ? "—" : `${signed(100 * r.g)}%`}</td>
                <td className="tabular py-2 text-right text-fg">
                  {r.m === null ? <span className="text-muted">—</span> : r.share === null ? <span className="text-muted">small move</span> : num(r.share)}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <p className="mt-3 text-[13px] leading-relaxed text-muted">
        0.50 means half the weekend move was still there. Above 1 means the move kept going.
      </p>

      <p className="mt-5 max-w-2xl text-[15px] leading-relaxed text-fg">
        One weekend is not evidence. The finding is the typical result across {research.periods} weekends.
      </p>
      <p className="mt-3 text-[13px] leading-relaxed text-muted">
        Both moves are measured from the Friday close, with the same rules as the research. Share still there is the Monday
        move divided by the weekend move, shown for weekend moves of 0.5% or more;
        faint rows moved less. &ldquo;—&rdquo;: no usable price at that exact hour.
      </p>
      <p className="mt-2 font-mono text-[10.5px] text-muted">
        Data provided by{" "}
        <a href={ATTRIBUTION.coingecko} target="_blank" rel="noopener noreferrer"
          className="text-fg underline decoration-line underline-offset-4 transition-colors hover:decoration-lilac">CoinGecko</a>
      </p>
    </>
  );
}
