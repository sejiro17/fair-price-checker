import Link from "next/link";
import { Suspense } from "react";
import { ChartFrame, MoveScatter, RangeChart, RatioBars, RingLegend } from "@/components/charts";
import { LastWeekendSection, ringLabel, weekendSpan } from "@/components/LastWeekend";
import { LampDrawing } from "@/components/Lamp";
import { pageMeta } from "@/lib/meta";
import { ATTRIBUTION, FINDINGS, LINES, WEEKEND_VOLUME, type Result } from "@/lib/content";
import { getLastWeekend, type LastWeekend } from "@/lib/last-weekend";
import { RESEARCH_PERIOD, stockWeekendPoints } from "@/lib/research";

export const metadata = pageMeta({
  title: "The weekend finding · Lightout",
  description: "What happened to tokenized stock prices on Solana between Friday's close and Monday's open, Jul 2025 to Nov 2026.",
  path: "/finding",
});

const pct = (x: number, dp = 2) => `${x < 0 ? "−" : ""}${Math.abs(x * 100).toFixed(dp)}%`;
const num = (x: number) => `${x < 0 ? "−" : ""}${Math.abs(x).toFixed(2)}`;
const range = (r: Pick<Result, "ci_low" | "ci_high">, f: (x: number) => string) => `${f(r.ci_low)} to ${f(r.ci_high)}`;

function Step({ n, takeaway, children }: { n: string; takeaway: string; children: React.ReactNode }) {
  return (
    <section className="mt-16 border-t border-line pt-8 md:mt-24">
      <p className="font-mono text-[11px] tracking-[0.16em] text-lilac">{n}</p>
      <h2 className="mt-3 font-serif text-[1.9rem] leading-[1.1] sm:text-4xl">{takeaway}</h2>
      {children}
    </section>
  );
}

/** The research scatter, plus last weekend's stocks as rings when they are loaded. Research dots and lines are unchanged. */
function Scatter({ last }: { last: LastWeekend | null }) {
  const F = FINDINGS;
  const wkFade = F.weekend_fade;
  const points = stockWeekendPoints();
  const fitted = points.filter((p) => Math.abs(p.m) >= 0.5).length;
  const beyond = points.filter((p) => Math.abs(p.m) > 10 || Math.abs(p.g) > 10).length;
  const date = last?.times.saturday ?? "";
  const rings = (last?.rows ?? []).flatMap((r) =>
    r.m === null || r.g === null ? [] : [{ symbol: r.asset.symbol, date, m: 100 * r.m, g: 100 * r.g }]);
  const label = last && rings.length ? `${ringLabel(last)}, ${weekendSpan(last)}` : "";
  return (
    <ChartFrame
      title="Weekend move vs Monday, one dot per stock-weekend"
      period={RESEARCH_PERIOD}
      summary={`Scatter of ${points.length} stock-weekends. Weekend move on the horizontal axis, the change from Friday's close to 30 minutes after Monday's open on the vertical. The dotted diagonal marks a move that fully held. Pre-registered slope on moves of 0.5% or more: ${num(F.weekend_slope.estimate)} (95% range ${range(F.weekend_slope, num)}); median share kept ${num(wkFade.estimate)} (${range(wkFade, num)}).${label ? ` Outlined rings: ${rings.length} stocks, ${label}.` : ""}`}
      caption={
        <>
          {points.length} stock-weekends from 14 stocks. Dots on the grey dotted diagonal kept their whole weekend move. The lilac
          dashed line is the pre-registered fit, which uses weekend moves of 0.5% or more ({fitted} stock-weekends, brighter dots; lighter dots are
          smaller moves, not used): slope <span className="tabular font-mono text-fg">{num(F.weekend_slope.estimate)}</span> (95%
          range {range(F.weekend_slope, num)}), and the median share of the move still there was{" "}
          <span className="tabular font-mono text-fg">{num(wkFade.estimate)}</span> ({range(wkFade, num)}). The ranges show how much
          each figure could shift if we had measured different weekends. 1 would mean the whole move held; 0, none of it. {beyond > 0 ? `${beyond} dots beyond ±10% are drawn at the edge.` : null}
        </>
      }
    >
      <MoveScatter points={points} fit={{ slope: F.weekend_fit_line.slope, intercept: 100 * F.weekend_fit_line.intercept }}
        rings={rings} ringLabel={label} />
      {last && rings.length ? <RingLegend label={ringLabel(last)} /> : null}
    </ChartFrame>
  );
}

async function ScatterLive() {
  return <Scatter last={await getLastWeekend()} />;
}

export default function FindingPage() {
  const F = FINDINGS;
  const drop = F.weekend_drop, rally = F.weekend_rally;
  const wkFade = F.weekend_fade, ntFade = F.weeknight_fade, diff = F.night_vs_weekend_fade;
  const vol = WEEKEND_VOLUME;
  const volRows = Object.entries(vol.ratios).map(([label, value]) => ({ label, value })).sort((a, b) => a.value - b.value);

  return (
    <article className="mx-auto max-w-3xl pt-10 md:pt-16">
      {/* a. Intro */}
      <div className="grid items-end gap-8 sm:grid-cols-[minmax(0,1fr)_auto]">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-muted">The weekend finding &middot; {RESEARCH_PERIOD}</p>
          <h1 className="mt-5 font-serif text-[2.6rem] leading-[1.03] sm:text-6xl">What happens to prices when Wall Street&rsquo;s lights go out?</h1>
        </div>
        <LampDrawing className="hidden w-24 opacity-60 sm:block" />
      </div>
      <p className="mt-6 max-w-2xl text-[16px] leading-relaxed text-muted">
        Tokenized stocks trade 24/7, but the real market shuts for about 65 hours every weekend, from Friday&rsquo;s 4 p.m.
        close in New York to Monday&rsquo;s 9:30 a.m. open. We followed 14 tokenized stocks and 2 ETFs on CoinGecko
        through the weekends from {RESEARCH_PERIOD}, and compared the weekend price with the price 30 minutes after Monday&rsquo;s open.
      </p>

      {/* b. Scatter (last weekend's rings stream in; the fallback is the same chart without them) */}
      <Step n="01" takeaway="Weekend moves in tokenized stocks typically fade by about half by early Monday.">
        <p className="mt-5 max-w-2xl text-[16px] leading-relaxed text-fg/90">
          Each dot is one stock over one weekend. Left to right is its weekend move from Friday&rsquo;s close to Sunday 20:00 UTC
          (left: it fell; right: it rose), and bottom to top is its price change from Friday&rsquo;s close to 30 minutes after
          Monday&rsquo;s open. A dot near the top means the Monday price was well above Friday&rsquo;s close; a dot near zero, on
          the horizontal middle line, means it was about where Friday closed.
        </p>
        <Suspense fallback={<Scatter last={null} />}>
          <ScatterLive />
        </Suspense>
      </Step>

      {/* b2. Last weekend (live context, not part of the research) */}
      <LastWeekendSection />

      {/* c. Headline */}
      <Step n="02" takeaway="The drop side is the clear finding.">
        <p className="mt-5 max-w-2xl text-[16px] leading-relaxed text-fg/90">
          Across 14 tokenized stocks (Jul 2025 to Nov 2026), after a weekend drop of 1% or more, Sunday sellers got on
          average about 1.2% less than the price 30 minutes after Monday&rsquo;s open.
        </p>
        <ChartFrame
          title="Sunday 20:00 UTC price vs 30 minutes after Monday's open, % of Friday close"
          period={RESEARCH_PERIOD}
          summary={`Sellers after weekend drops of 1% or more: ${pct(drop.estimate)} less on average (95% range ${range(drop, pct)}). Buyers after weekend rallies of 1% or more: ${pct(rally.estimate)} more on average, but the range (${range(rally, pct)}) crosses zero: no clear pattern.`}
          caption={
            <>
              Dots are averages; lines are 95% ranges. Sellers: {drop.n} stock-weekends from {drop.periods} weekends. Buyers:{" "}
              {rally.n} stock-weekends from {rally.periods} weekends. The buyers&rsquo; range crosses zero, so the rally side
              shows no clear pattern. Fees and the price impact of trading are not included.
            </>
          }
        >
          <RangeChart
            domain={[-0.01, 0.025]}
            refs={[{ at: 0, label: "0" }]}
            tick={(v) => pct(v, 1)}
            ticks={[-0.01, 0, 0.01, 0.02]}
            rows={[
              { label: "Sellers after drops of 1% or more", sub: "got less", est: drop.estimate, lo: drop.ci_low, hi: drop.ci_high, tone: "coral", valueLabel: pct(drop.estimate) },
              { label: "Buyers after rallies of 1% or more", sub: "no clear pattern", est: rally.estimate, lo: rally.ci_low, hi: rally.ci_high, tone: "muted", valueLabel: pct(rally.estimate) },
            ]}
          />
        </ChartFrame>
      </Step>

      {/* d. Weeknights vs weekends */}
      <Step n="03" takeaway="Night moves held. Weekend moves faded.">
        <ChartFrame
          title="Share of the move still there at the next open (median)"
          period={RESEARCH_PERIOD}
          summary={`Weeknights: ${num(ntFade.estimate)} of the move was still there at the next open (95% range ${range(ntFade, num)}). Weekends: ${num(wkFade.estimate)} (${range(wkFade, num)}). Difference ${num(diff.difference)} (${num(diff.ci_low)} to ${num(diff.ci_high)}).`}
          caption={
            <>
              Weeknights: {ntFade.n.toLocaleString("en-US")} stock-nights from {ntFade.periods} nights, close to midnight New York
              time. Weekends: {wkFade.n} stock-weekends from {wkFade.periods} weekends. Both use moves of 0.5% or more. Weeknight
              minus weekend: <span className="tabular font-mono text-fg">+{num(diff.difference)}</span> (95% range +{num(diff.ci_low)} to +{num(diff.ci_high)}).
              This is consistent with tokens following the real stock&rsquo;s after-hours and overnight trading on weeknights,
              and having nothing to follow at weekends. We did not test the cause.
            </>
          }
        >
          <RangeChart
            domain={[0, 1.5]}
            refs={[{ at: 0, label: "none held" }, { at: 1, label: "fully held" }]}
            tick={num}
            ticks={[0, 0.5, 1, 1.5]}
            rows={[
              { label: "Weeknights", sub: "held", est: ntFade.estimate, lo: ntFade.ci_low, hi: ntFade.ci_high, tone: "fg", valueLabel: num(ntFade.estimate) },
              { label: "Weekends", sub: "faded by about half", est: wkFade.estimate, lo: wkFade.ci_low, hi: wkFade.ci_high, tone: "lilac", valueLabel: num(wkFade.estimate) },
            ]}
          />
        </ChartFrame>
      </Step>

      {/* e. Weekend volume */}
      <Step n="04" takeaway="In the pools we checked, weekend trading is thinner.">
        <p className="mt-5 max-w-2xl text-[16px] leading-relaxed text-fg/90">
          In the Solana pools we checked, weekend hourly trading volume has run at roughly a quarter to a third of weekday levels.
        </p>
        <ChartFrame
          title="Median weekend hourly volume, as % of weekday"
          period={`Pool histories to ${vol.window_end}`}
          summary={`Weekend hourly volume as a share of weekday, medians, for the 5 xStocks pools checked: ${volRows.map((r) => `${r.label} ${Math.round(r.value * 100)}%`).join(", ")}.`}
          caption={
            <>
              The biggest Solana pool for each of the 5 xStocks tokens checked, using each pool&rsquo;s full history to{" "}
              {vol.window_end}; hours without trades count as zero. This is trading volume, not cost: whether trading costs more
              on weekends has not been settled yet.
            </>
          }
        >
          <RatioBars rows={volRows} />
        </ChartFrame>
        <p className="mt-2 font-mono text-[10.5px] text-muted">
          On-chain data provided by{" "}
          <a href={ATTRIBUTION.geckoterminal} target="_blank" rel="noopener noreferrer"
            className="text-fg underline decoration-line underline-offset-4 transition-colors hover:decoration-lilac">GeckoTerminal</a>
        </p>
      </Step>

      {/* f. What this means for you */}
      <section className="mt-16 rounded-2xl border border-line bg-[#0c0c0c] p-6 sm:p-8 md:mt-24">
        <h2 className="font-serif text-3xl">What this means for you</h2>
        <ul className="mt-5 space-y-4 text-[15px] leading-relaxed text-fg/90">
          <li className="flex gap-3"><span className="font-mono text-lilac">1</span><span>After a weekend drop of 1% or more, selling on Sunday has on average got about 1.2% less than the price 30 minutes after Monday&rsquo;s open, across 14 stocks.</span></li>
          <li className="flex gap-3"><span className="font-mono text-lilac">2</span><span>{LINES.finding_rally} On weeknights, moves typically held until the next open.</span></li>
          <li className="flex gap-3"><span className="font-mono text-lilac">3</span><span>These are historical averages, not advice and not a promise. Individual weekends vary widely, fees are not included, and past patterns may not repeat.</span></li>
        </ul>
        <Link href="/method" className="mt-7 inline-flex items-center gap-2 font-mono text-xs text-fg underline decoration-line underline-offset-4 hover:decoration-lilac">
          How the numbers are made <span aria-hidden="true">&rarr;</span>
        </Link>
      </section>
    </article>
  );
}
