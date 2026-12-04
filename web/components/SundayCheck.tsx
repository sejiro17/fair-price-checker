"use client";

import { useEffect, useRef, useState } from "react";

// The homepage's Sunday check: the finding card's seller figure (weekend_drop) applied to $100 or $1,000, plus the
// live sell impact on Jupiter, before fees, for the chosen stock and amount. The figure is the 14-stock average: one stock's own
// weekends are too few to stand alone (findings_summary.md), so it does not change with the stock.
// The live cost (Jupiter's sell price impact) comes from /api/sunday-cost each time the stock or amount changes,
// including the first view; the server reuses quotes up to 10 minutes old and caps its Jupiter calls (lib/jupiter.ts).
// One request per stock and amount at a time, so fast repeated clicks send no duplicates.

export type Seller = { estimate: number; ci_low: number; ci_high: number; n: number; threshold: number };
type LiveCost = { pct: number } | { unavailable: true };

const AMOUNTS = [100, 1_000];
const UNAVAILABLE: LiveCost = { unavailable: true };
const amountLabel = (usd: number) => `$${String(usd).replace(/\B(?=(\d{3})+(?!\d))/g, ",")}`;
const dollars = (x: number) => `$${(Math.round(x * 10) / 10).toFixed(2)}`; // to the nearest 10 cents ("about")
/** An impact that rounds to 0.00% is shown as "<0.01%". */
const impact = (x: number) => (Math.abs(x) < 0.005 ? "<0.01%" : `${x < 0 ? "−" : ""}${Math.abs(x).toFixed(2)}%`);

const focus = "focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-lilac";

export function SundayCheck({ stocks, seller }: { stocks: string[]; seller: Seller }) {
  const [symbol, setSymbol] = useState(stocks[0]);
  const [amount, setAmount] = useState(AMOUNTS[1]);
  const [live, setLive] = useState<Record<string, LiveCost>>({});
  const asking = useRef(new Set<string>());
  const key = `${symbol}:${amount}`;

  useEffect(() => {
    if (asking.current.has(key)) return; // already asked and not answered yet
    asking.current.add(key);
    fetch(`/api/sunday-cost?symbol=${encodeURIComponent(symbol)}&usd=${amount}`, { cache: "no-store" })
      .then((r) => (r.ok ? (r.json() as Promise<LiveCost>) : UNAVAILABLE))
      .catch(() => UNAVAILABLE)
      .then((value) => {
        asking.current.delete(key);
        setLive((m) => ({ ...m, [key]: "pct" in value && Number.isFinite(value.pct) ? value : UNAVAILABLE }));
      });
  }, [key, symbol, amount]);

  const now = live[key];
  return (
    <section id="sunday-check" aria-labelledby="sunday-check-title"
      className="mt-5 scroll-mt-6 rounded-2xl border border-line bg-[#0c0c0c] p-6 sm:p-8 md:p-10">
      <h2 id="sunday-check-title" className="font-serif text-2xl">Sunday check</h2>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <select aria-label="Stock" value={symbol} onChange={(e) => setSymbol(e.target.value)}
          className={`rounded-full border border-line bg-ink px-3 py-1.5 font-mono text-xs text-fg ${focus}`}>
          {stocks.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <div role="group" aria-label="Amount" className="flex gap-2">
          {AMOUNTS.map((usd) => (
            <button key={usd} type="button" aria-pressed={amount === usd} onClick={() => setAmount(usd)}
              className={`tabular rounded-full border px-3 py-1.5 font-mono text-xs transition-colors ${focus} ${
                amount === usd ? "border-lilac text-fg" : "border-line text-muted hover:text-fg"}`}>
              {amountLabel(usd)}
            </button>
          ))}
        </div>
      </div>
      <p className="mt-5 font-mono text-[11px] text-muted">Past average</p>
      <p aria-live="polite" className="mt-1 font-serif text-[1.7rem] leading-tight text-fg sm:text-3xl">
        About <span className="tabular">{dollars(amount * seller.estimate)}</span> less than Monday&rsquo;s price
      </p>
      <p className="tabular mt-1 font-mono text-[11px] text-muted">
        range {dollars(amount * seller.ci_low)} to {dollars(amount * seller.ci_high)}
      </p>
      <p aria-live="polite" className="mt-4 font-mono text-[12px] text-muted">
        {now && "unavailable" in now ? "Live impact unavailable right now" : (
          <>Live sell impact on Jupiter, before fees: <span className="tabular text-fg">{now ? impact(now.pct) : "—"}</span></>
        )}
      </p>
      <p className="mt-4 font-mono text-[10.5px] leading-relaxed text-muted">
        Past average over {seller.n} stock-weekends with drops of {+(seller.threshold * 100).toFixed(2)}% or more, not a prediction. Lightout only checks the cost. Trade on Jupiter.
      </p>
    </section>
  );
}
