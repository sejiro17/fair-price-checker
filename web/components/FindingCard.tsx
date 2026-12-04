import Link from "next/link";
import { FindingQuestion } from "@/components/FindingQuestion";
import { FINDINGS, LINES, SELLER, resultDetail } from "@/lib/content";

/**
 * The weekend finding, shown on every status, as a one-tap question (FindingQuestion). Static: it is part of the page
 * shell, not live data. The main line is word for word from findings_summary.md; the kicker supplies the "1% or more"
 * that "this big" refers to, since this line is shown outside a stock card here. The <noscript> copy puts the finding
 * and its stats line in the page HTML for visitors and crawlers without JavaScript.
 */
export function FindingCard() {
  const threshold = `${+(SELLER.threshold * 100).toFixed(2)}%`;
  const kicker = <>Weekend drops of 1% or more &middot; 14 stocks</>;
  const detail = resultDetail(FINDINGS.weekend_drop);
  return (
    <section aria-labelledby="finding-title" className="mt-6 md:mt-20">
      <h2 id="finding-title" className="font-serif text-3xl">The weekend finding</h2>
      <div className="mt-3 rounded-2xl border border-line bg-[#0c0c0c] p-5 sm:p-8 md:mt-5 md:p-10">
        <FindingQuestion
          question={`A stock fell more than ${threshold} over the weekend. On Monday, will its price be higher or lower than Sunday’s?`}
          kicker={kicker} sentence={LINES.weekend_drop} detail={detail}>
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
        </FindingQuestion>
        <noscript>
          <p className="mt-6 font-mono text-[11px] uppercase tracking-[0.14em] text-muted">{kicker}</p>
          <p className="mt-3 font-serif text-[1.45rem] leading-snug text-fg sm:text-2xl">{LINES.weekend_drop}</p>
          <p className="tabular mt-4 font-mono text-[11px] leading-relaxed text-muted">{detail}</p>
        </noscript>
        <p className="mt-5 text-[13px] leading-relaxed text-muted">
          A tokenized stock is a token on Solana that follows a real share&rsquo;s price. NVDAx follows Nvidia.
        </p>
      </div>
    </section>
  );
}
