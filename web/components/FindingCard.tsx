import Link from "next/link";
import { DROP_NUMBER, FINDINGS, LINES, resultDetail } from "@/lib/content";

/**
 * The weekend finding, shown on every status. Static: it is part of the page shell, not live data.
 * The main line is word for word from findings_summary.md; the kicker supplies the "1% or more" that
 * "this big" refers to, since this line is shown outside a stock card here.
 */
export function FindingCard() {
  return (
    <section aria-labelledby="finding-title" className="mt-11 md:mt-20">
      <h2 id="finding-title" className="font-serif text-3xl">The weekend finding</h2>
      <div className="mt-5 grid gap-6 rounded-2xl border border-line bg-[#0c0c0c] p-6 sm:p-8 md:grid-cols-[auto_minmax(0,1fr)] md:gap-12 md:p-10">
        <div className="md:border-r md:border-line md:pr-12">
          <p className="tabular font-mono text-6xl leading-none tracking-tight text-fg sm:text-7xl">{DROP_NUMBER}</p>
          <p className="mt-3 font-mono text-[11px] uppercase tracking-[0.14em] text-muted">What Sunday sellers gave up</p>
        </div>
        <div className="flex flex-col justify-center">
          <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-muted">Weekend drops of 1% or more &middot; 14 stocks</p>
          <p className="mt-3 font-serif text-[1.45rem] leading-snug text-fg sm:text-2xl">{LINES.weekend_drop}</p>
          <p className="tabular mt-4 font-mono text-[11px] leading-relaxed text-muted">{resultDetail(FINDINGS.weekend_drop)}</p>
          <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3">
            <a href="#sunday-check" className="inline-flex w-fit items-center rounded-full bg-lilac px-4 py-2 font-mono text-xs text-ink transition-colors hover:bg-lilac/85 focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-lilac">
              Try the Sunday check
            </a>
            <Link href="/finding" className="inline-flex w-fit items-center gap-2 font-mono text-xs text-fg underline decoration-line underline-offset-4 transition-colors hover:decoration-lilac">
              See the research <span aria-hidden="true">&rarr;</span>
            </Link>
            <Link href="/finding#last-weekend" className="inline-flex w-fit items-center gap-2 font-mono text-xs text-muted underline decoration-line underline-offset-4 transition-colors hover:text-fg hover:decoration-lilac">
              Last weekend: how it played out <span aria-hidden="true">&rarr;</span>
            </Link>
          </div>
          <p className="mt-5 text-[13px] leading-relaxed text-muted">
            A tokenized stock is a token on Solana that follows a real share&rsquo;s price. NVDAx follows Nvidia.
          </p>
        </div>
      </div>
    </section>
  );
}
