"use client";

import { Suspense, use, useState } from "react";

// The homepage's Sunday check: the finding card's seller figure (weekend_drop) applied to $100 or $1,000, plus the
// sell cost the token page last quoted on Jupiter for the chosen stock and amount. The figure is the 14-stock
// average: one stock's own weekends are too few to stand alone (findings_summary.md), so it does not change with the
// stock. The cost arrives as a promise (cached quotes only, never a new call) and is "—" until it does, or if none.

export type Seller = { estimate: number; ci_low: number; ci_high: number; n: number; threshold: number };
export type SellCosts = Record<string, Record<number, number | null> | null>;

const AMOUNTS = [100, 1_000];
const amountLabel = (usd: number) => `$${String(usd).replace(/\B(?=(\d{3})+(?!\d))/g, ",")}`;
const dollars = (x: number) => `$${(Math.round(x * 10) / 10).toFixed(2)}`; // to the nearest 10 cents ("about")
const cost = (x: number | null | undefined) => (x == null ? "—" : `${x < -0.005 ? "−" : ""}${Math.abs(x).toFixed(2)}%`);

const focus = "focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-lilac";

export function SundayCheck({ stocks, seller, costs }: { stocks: string[]; seller: Seller; costs: Promise<SellCosts> }) {
  const [symbol, setSymbol] = useState(stocks[0]);
  const [amount, setAmount] = useState(AMOUNTS[1]);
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
      <p aria-live="polite" className="mt-5 font-serif text-[1.7rem] leading-tight text-fg sm:text-3xl">
        About <span className="tabular">{dollars(amount * seller.estimate)}</span> less than Monday
      </p>
      <p className="tabular mt-1 font-mono text-[11px] text-muted">
        range {dollars(amount * seller.ci_low)} to {dollars(amount * seller.ci_high)}
      </p>
      <p className="mt-4 font-mono text-[12px] text-muted">
        Live cost on Jupiter:{" "}
        <span className="tabular text-fg">
          <Suspense fallback="—"><Cost costs={costs} symbol={symbol} amount={amount} /></Suspense>
        </span>
      </p>
      <p className="mt-4 font-mono text-[10.5px] leading-relaxed text-muted">
        Past average over {seller.n} stock-weekends with drops of {+(seller.threshold * 100).toFixed(2)}% or more, not a prediction.
      </p>
    </section>
  );
}

function Cost({ costs, symbol, amount }: { costs: Promise<SellCosts>; symbol: string; amount: number }) {
  return cost(use(costs)[symbol]?.[amount]);
}
