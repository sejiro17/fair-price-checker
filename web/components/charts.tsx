// Minimal, server-rendered SVG charts for historical research results (no live data). The only client JavaScript is
// Reveal, which plays the one-time entrance animation (rv-* classes, see globals.css).
// Thin marks, hairline axes, no gridline clutter. Hover tooltips use native SVG <title> elements; every chart
// also has a text summary for screen readers and for anyone who prefers words.

const FG = "#EDEDED";
const MUTED = "#8A8A8A";
const LINE = "#2A2A2A";
const LILAC = "#C4B0FF"; // brand accent; never used to mean "up"
const CORAL = "#F08A7A";

/** Per-element animation delay for the entrance animation (read by the rv-* classes). */
const delay = (s: number) => ({ "--d": `${s.toFixed(2)}s` }) as React.CSSProperties;

const signed = (x: number, dp = 1) => {
  const r = Number(x.toFixed(dp)); // sign follows the figure as shown
  return `${r > 0 ? "+" : r < 0 ? "−" : ""}${Math.abs(r).toFixed(dp)}`;
};

import { Reveal } from "@/components/Motion";

export function ChartFrame({ title, period, summary, children, caption }: {
  title: string; period: string; summary: string; children: React.ReactNode; caption?: React.ReactNode;
}) {
  return (
    <figure className="mt-6">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-muted">{title}</p>
        <p className="font-mono text-[11px] text-muted">{period}</p>
      </div>
      <Reveal className="mt-3 rounded-2xl border border-line bg-[#0c0c0c] p-3 sm:p-5" role="img" aria-label={summary}>
        {children}
      </Reveal>
      <figcaption className="mt-3 text-[13px] leading-relaxed text-muted">
        {caption}
        <span className="sr-only"> {summary}</span>
      </figcaption>
    </figure>
  );
}

/* ---------- Scatter: weekend move (x) vs Monday gap (y) ---------- */

export type Point = { symbol: string; date: string; m: number; g: number };

/** fit: the pre-registered fitted line in % units (g = intercept + slope * m), drawn across the visible range. */
/** A right-aligned line label on a small dark box. JetBrains Mono advances are 0.6 em, so the box width is exact. */
function LineLabel({ right, baseline, color, text, size = 9.5, under }: {
  right: number; baseline: number; color: string; text: string; size?: number; under?: React.ReactNode;
}) {
  const padX = 4, padY = 3, w = text.length * size * 0.6 + 2 * padX, h = size + 2 * padY;
  const box = { x: right - w, y: baseline - size * 0.8 - padY, width: w, height: h };
  const clipId = `label-${Math.round(right)}-${Math.round(baseline)}`; // one chart per page, labels never share a spot
  return (
    <g>
      <rect {...box} rx="3" fill="#0c0c0c" fillOpacity="0.92" />
      {under ? (
        <>
          <clipPath id={clipId}><rect {...box} /></clipPath>
          <g clipPath={`url(#${clipId})`}>{under}</g>
        </>
      ) : null}
      <text x={right - padX} y={baseline} textAnchor="end" fontSize={size} fill={color} fontFamily="var(--font-jetbrains-mono)">{text}</text>
    </g>
  );
}

/**
 * rings: extra stock-weekends drawn as outlined lilac rings on top (last weekend on the Finding page), labelled with
 * ringLabel in their tooltips. They are not part of the research and change nothing else in the chart.
 */
export function MoveScatter({ points, fit, limit = 10, fitMin = 0.5, rings = [], ringLabel = "" }: {
  points: Point[]; fit?: { slope: number; intercept: number }; limit?: number; fitMin?: number; rings?: Point[]; ringLabel?: string;
}) {
  const W = 400, H = 340, L = 34, R = 10, T = 12, B = 34;
  const x = (v: number) => L + ((Math.max(-limit, Math.min(limit, v)) + limit) / (2 * limit)) * (W - L - R);
  const y = (v: number) => T + (1 - (Math.max(-limit, Math.min(limit, v)) + limit) / (2 * limit)) * (H - T - B);
  const ticks = [-limit, -limit / 2, 0, limit / 2, limit];
  const faint = points.filter((p) => Math.abs(p.m) < fitMin);
  const main = points.filter((p) => Math.abs(p.m) >= fitMin);
  const dot = (p: Point, i: number, faintDot: boolean) => {
    const out = Math.abs(p.m) > limit || Math.abs(p.g) > limit;
    return (
      <circle key={`${faintDot ? "f" : "m"}${i}`} cx={x(p.m)} cy={y(p.g)} r={faintDot ? 1.6 : 2}
        fill={faintDot ? MUTED : FG} fillOpacity={faintDot ? 0.28 : 0.55}>
        <title>{`${p.symbol}, weekend of ${p.date}: move ${signed(p.m, 2)}%, Monday ${signed(p.g, 2)}%${out ? " (beyond the axis, drawn at the edge)" : ""}`}</title>
      </circle>
    );
  };
  const bands = Array.from({ length: 10 }, (_, b) => b);
  const band = (p: Point) => Math.min(9, Math.floor(((Math.max(-limit, Math.min(limit, p.m)) + limit) / (2 * limit)) * 10));
  const diagonal = (
    <line x1={x(-limit)} y1={y(-limit)} x2={x(limit)} y2={y(limit)} stroke={MUTED} strokeWidth="1" strokeDasharray="1.5 3" strokeLinecap="round" />
  );
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="mx-auto block w-full max-w-[560px]" aria-hidden="true">
      {/* axes through zero */}
      <line x1={x(-limit)} x2={x(limit)} y1={y(0)} y2={y(0)} stroke={LINE} strokeWidth="1" />
      <line x1={x(0)} x2={x(0)} y1={y(-limit)} y2={y(limit)} stroke={LINE} strokeWidth="1" />
      {ticks.map((t) => (
        <g key={t} fontFamily="var(--font-jetbrains-mono)" fontSize="9" fill={MUTED}>
          <text x={x(t)} y={H - B + 14} textAnchor="middle">{t === 0 ? "0" : `${signed(t, 0)}%`}</text>
          {t !== 0 ? <text x={L - 5} y={y(t) + 3} textAnchor="end">{`${signed(t, 0)}%`}</text> : null}
        </g>
      ))}
      {/* the "move fully held" diagonal (g = m): grey, dotted */}
      <g className="rv-draw" style={delay(0.1)}>{diagonal}</g>
      {/* dots fade in left to right, in ten bands (one animated group per band keeps the markup light) */}
      {bands.map((b) => (
        <g key={b} className="rv-fade" style={delay(0.06 * b)}>
          {faint.map((p, i) => (band(p) === b ? dot(p, i, true) : null))}
          {main.map((p, i) => (band(p) === b ? dot(p, i, false) : null))}
        </g>
      ))}
      {/* the pre-registered fitted line: thin, dashed, lilac; drawn over the dots */}
      {fit ? (
        <g className="rv-draw" style={delay(0.55)}>
          <line x1={x(-limit)} y1={y(fit.intercept - fit.slope * limit)} x2={x(limit)} y2={y(fit.intercept + fit.slope * limit)}
            stroke={LILAC} strokeWidth="1.25" strokeDasharray="5 4" />
        </g>
      ) : null}
      {/* last weekend: outlined rings over everything above, appearing after the fitted line */}
      {rings.length ? (
        <g className="rv-fade" style={delay(0.85)}>
          {rings.map((p) => {
            const out = Math.abs(p.m) > limit || Math.abs(p.g) > limit;
            return (
              <circle key={p.symbol} cx={x(p.m)} cy={y(p.g)} r="4.25" fill="none" stroke={LILAC} strokeWidth="1.25">
                <title>{`${p.symbol}, ${ringLabel}: move ${signed(p.m, 2)}%, Monday ${signed(p.g, 2)}%${out ? " (beyond the axis, drawn at the edge)" : ""}`}</title>
              </circle>
            );
          })}
        </g>
      ) : null}
      {/* line labels last, on small dark boxes, so no dot sits on top of them */}
      {/* left of the diagonal's top end, so the box never covers the line (it crosses x(limit) - 22 at the box's bottom) */}
      <g className="rv-fade" style={delay(1.1)}>
      <LineLabel right={x(limit) - 24} baseline={y(limit) + 13} color={MUTED} text="move fully held" />
      {fit ? (
        // this box crosses the diagonal, so the diagonal is drawn again between the box and the text: the line stays whole
        <LineLabel right={x(limit) - 2} baseline={y(fit.intercept + fit.slope * limit) - 8} text="fitted line (moves of 0.5% or more)" color={LILAC} under={diagonal} />
      ) : null}
      </g>
      <text x={(L + W - R) / 2} y={H - 4} textAnchor="middle" fontSize="9.5" fill={MUTED} fontFamily="var(--font-jetbrains-mono)">
        Weekend move, Friday close to Sunday 20:00 UTC
      </text>
      <text transform={`translate(10 ${(T + H - B) / 2}) rotate(-90)`} textAnchor="middle" fontSize="9.5" fill={MUTED} fontFamily="var(--font-jetbrains-mono)">
        At Monday open + 30 min, from Friday close
      </text>
    </svg>
  );
}

/** Legend entry for MoveScatter's rings. */
export function RingLegend({ label }: { label: string }) {
  return (
    <p className="mt-2 flex items-center justify-center gap-2 font-mono text-[10.5px] text-muted">
      <svg width="11" height="11" viewBox="0 0 11 11" aria-hidden="true">
        <circle cx="5.5" cy="5.5" r="4.25" fill="none" stroke={LILAC} strokeWidth="1.25" />
      </svg>
      {label}
    </p>
  );
}

/* ---------- Estimates with 95% ranges (dot + line) ---------- */

export type RangeRow = { label: string; sub?: string; est: number; lo: number; hi: number; tone: "coral" | "lilac" | "fg" | "muted"; valueLabel: string };
const toneColor = { coral: CORAL, lilac: LILAC, fg: FG, muted: MUTED };

export function RangeChart({ rows, domain, refs = [], tick, ticks }: {
  rows: RangeRow[]; domain: [number, number]; refs?: { at: number; label: string }[]; tick: (v: number) => string; ticks: number[];
}) {
  const W = 400, rowH = 64, T = 22, B = 26, L = 8, R = 8;
  const H = T + rows.length * rowH + B;
  const x = (v: number) => L + ((v - domain[0]) / (domain[1] - domain[0])) * (W - L - R);
  const anchor = (v: number) => (x(v) < L + 30 ? "start" : x(v) > W - R - 30 ? "end" : "middle");
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="block w-full" aria-hidden="true">
      {refs.map((r) => (
        <g key={r.label}>
          <text x={x(r.at)} y={T - 10} textAnchor={anchor(r.at)} fontSize="9" fill={MUTED} fontFamily="var(--font-jetbrains-mono)">{r.label}</text>
          {/* drawn only beside the marks, so it never crosses the row labels */}
          {rows.map((_, i) => {
            const cy = T + i * rowH + 40;
            return <line key={i} x1={x(r.at)} x2={x(r.at)} y1={cy - 11} y2={cy + 11} stroke={LINE} strokeWidth="1" strokeDasharray={r.at === 0 ? undefined : "3 3"} />;
          })}
        </g>
      ))}
      {rows.map((r, i) => {
        const cy = T + i * rowH + 40;
        const c = toneColor[r.tone];
        return (
          <g key={r.label}>
            <text x={L} y={cy - 18} fontSize="11" fill={FG} fontFamily="var(--font-inter)">{r.label}</text>
            {r.sub ? <text x={W - R} y={cy - 18} textAnchor="end" fontSize="9.5" fill={MUTED} fontFamily="var(--font-jetbrains-mono)">{r.sub}</text> : null}
            <g className="rv-draw" style={delay(0.15 * i)}>
              <line x1={x(r.lo)} x2={x(r.hi)} y1={cy} y2={cy} stroke={c} strokeWidth="2" strokeLinecap="round" opacity="0.55" />
              <line x1={x(r.lo)} x2={x(r.lo)} y1={cy - 4} y2={cy + 4} stroke={c} strokeWidth="1.25" opacity="0.7" />
              <line x1={x(r.hi)} x2={x(r.hi)} y1={cy - 4} y2={cy + 4} stroke={c} strokeWidth="1.25" opacity="0.7" />
            </g>
            <g className="rv-fade" style={delay(0.5 + 0.15 * i)}>
              <circle cx={x(r.est)} cy={cy} r="5" fill={c} stroke="#0c0c0c" strokeWidth="2" />
              <text x={x(r.est)} y={cy + 19} textAnchor="middle" fontSize="10" fill={FG} fontFamily="var(--font-jetbrains-mono)">{r.valueLabel}</text>
            </g>
            <rect x={L} y={cy - 12} width={W - L - R} height={24} fill="transparent">
              <title>{`${r.label}: ${r.valueLabel} (95% range ${tick(r.lo)} to ${tick(r.hi)})${r.sub ? ` · ${r.sub}` : ""}`}</title>
            </rect>
          </g>
        );
      })}
      {ticks.map((t) => (
        <text key={t} x={x(t)} y={H - 6} textAnchor={anchor(t)} fontSize="9" fill={MUTED} fontFamily="var(--font-jetbrains-mono)">
          {tick(t)}
        </text>
      ))}
    </svg>
  );
}

/* ---------- Ratio bars: weekend volume as % of weekday ---------- */

export function RatioBars({ rows }: { rows: { label: string; value: number }[] }) {
  const W = 400, rowH = 34, T = 22, B = 22, L = 56, R = 40;
  const H = T + rows.length * rowH + B;
  const x = (v: number) => L + v * (W - L - R);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="block w-full" aria-hidden="true">
      <line x1={x(1)} x2={x(1)} y1={T - 6} y2={H - B} stroke={LINE} strokeDasharray="3 3" />
      <text x={x(1)} y={T - 10} textAnchor="middle" fontSize="9" fill={MUTED} fontFamily="var(--font-jetbrains-mono)">weekday level</text>
      <line x1={x(0)} x2={x(0)} y1={T - 6} y2={H - B} stroke={LINE} />
      {rows.map((r, i) => {
        const cy = T + i * rowH + rowH / 2;
        return (
          <g key={r.label}>
            <text x={L - 8} y={cy + 4} textAnchor="end" fontSize="11" fill={FG} fontFamily="var(--font-jetbrains-mono)">{r.label}</text>
            <rect className="rv-grow" style={delay(0.08 * i)} x={x(0)} y={cy - 7} width={x(r.value) - x(0)} height={14} rx="3" fill={FG} fillOpacity="0.75">
              <title>{`${r.label}: weekend hourly volume ${Math.round(r.value * 100)}% of weekday (medians)`}</title>
            </rect>
            <text className="rv-fade" style={delay(0.5 + 0.08 * i)} x={x(r.value) + 6} y={cy + 4} fontSize="10.5" fill={FG} fontFamily="var(--font-jetbrains-mono)">{Math.round(r.value * 100)}%</text>
          </g>
        );
      })}
      {[0, 0.5, 1].map((t) => (
        <text key={t} x={x(t)} y={H - 6} textAnchor="middle" fontSize="9" fill={MUTED} fontFamily="var(--font-jetbrains-mono)">{`${t * 100}%`}</text>
      ))}
    </svg>
  );
}

/* ---------- Past weekends for one token: move and Monday gap, most recent first ---------- */

export function PastWeekends({ rows, notes = {} }: { rows: [string, number, number][]; notes?: Record<string, string> }) {
  // Footnote markers, numbered in the order the noted weekends appear in the table.
  const marked = rows.map(([d]) => d).filter((d) => d in notes);
  const max = Math.max(1, ...rows.flatMap(([, m, g]) => [Math.abs(m), Math.abs(g)]));
  const Bar = ({ v }: { v: number }) => {
    const w = (Math.abs(v) / max) * 50;
    return (
      <div className="relative h-2.5 w-full" aria-hidden="true">
        <div className="absolute inset-y-0 left-1/2 w-px bg-line" />
        <div className={`absolute inset-y-0 rounded-sm ${v >= 0 ? "rv-grow bg-up/80" : "rv-grow-r bg-coral/80"}`}
          style={v >= 0 ? { left: "50%", width: `${w}%` } : { right: "50%", width: `${w}%` }} />
      </div>
    );
  };
  const date = (s: string) => new Date(`${s}T12:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "2-digit", timeZone: "UTC" });
  return (
    <>
    <table className="w-full font-mono text-[11.5px]">
      <thead>
        <tr className="border-b border-line text-left text-[10.5px] uppercase tracking-[0.12em] text-muted">
          <th className="py-2.5 pr-3 font-normal">Weekend</th>
          <th className="py-2.5 pr-3 font-normal" colSpan={2}>Weekend move</th>
          <th className="py-2.5 font-normal" colSpan={2}>At Monday open +30 min</th>
        </tr>
      </thead>
      <tbody>
        {rows.map(([d, m, g], i) => (
          <tr key={d} className="border-b border-line last:border-b-0" style={delay(0.03 * i)}>
            <td className="tabular whitespace-nowrap py-2 pr-3 text-muted">
              {date(d)}
              {d in notes ? <sup className="ml-0.5 text-lilac" aria-label={`note ${marked.indexOf(d) + 1}`}>{marked.indexOf(d) + 1}</sup> : null}
            </td>
            <td className="w-[22%] py-2 pr-2"><Bar v={m} /></td>
            <td className={`tabular w-[13%] py-2 pr-3 text-right ${m >= 0 ? "text-up" : "text-coral"}`}>{signed(m, 2)}%</td>
            <td className="w-[22%] py-2 pr-2"><Bar v={g} /></td>
            <td className={`tabular w-[13%] py-2 text-right ${g >= 0 ? "text-up" : "text-coral"}`}>{signed(g, 2)}%</td>
          </tr>
        ))}
      </tbody>
    </table>
    {marked.length ? (
      <ol className="mt-3 space-y-1 font-mono text-[11px] leading-relaxed text-muted">
        {marked.map((d, i) => (
          <li key={d}><span className="text-lilac">{i + 1}</span> {date(d)}: {notes[d]}</li>
        ))}
      </ol>
    ) : null}
    </>
  );
}
