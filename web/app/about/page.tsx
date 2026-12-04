import Link from "next/link";
import { DROP_NUMBER, SELLER } from "@/lib/content";
import { pageMeta } from "@/lib/meta";

export const metadata = pageMeta({
  title: "About · Lightout",
  description: "What Lightout is, what it found, what it is not, and who made it.",
  path: "/about",
});

// The two numbers come from the finding card's source (lib/content.ts: DROP_NUMBER and SELLER, both weekend_drop),
// which fails the build if the export lacks them.

const linkCls = "text-fg underline decoration-line underline-offset-4 hover:decoration-lilac";

function Block({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="grid gap-3 border-t border-line py-8 md:grid-cols-[minmax(0,3fr)_minmax(0,8fr)] md:gap-10 md:py-10">
      <h2 className="font-serif text-2xl leading-tight md:text-[1.7rem]">{title}</h2>
      <div className="space-y-4 text-[15px] leading-relaxed text-muted">{children}</div>
    </section>
  );
}

export default function AboutPage() {
  return (
    <article className="pt-10 md:pt-16">
      <h1 className="font-mono text-[11px] uppercase tracking-[0.18em] text-muted">About</h1>

      <div className="mt-8">
        <Block title="What Lightout is">
          <p>
            Some US stocks now trade on Solana as tokens, around the clock, so you can buy or sell them even when Wall
            Street is shut. Lightout measures whether selling on Sunday costs you.
          </p>
        </Block>

        <Block title="What it found">
          <p>
            After weekend drops of 1% or more, Sunday sellers got on average about {DROP_NUMBER} less than the price 30
            minutes after Monday&rsquo;s open, across {SELLER.periods} weekends. See the{" "}
            <Link href="/finding" className={linkCls}>Finding</Link> and <Link href="/method" className={linkCls}>Method</Link>{" "}
            pages for the evidence and the limits.
          </p>
        </Block>

        <Block title="What it is not">
          <p>
            Lightout does not trade for you or hold your money. It checks the cost. If you want to trade, the stock pages
            link to Jupiter, where the trade happens. It shows averages from past weekends, not predictions, and it is not
            financial advice.
          </p>
        </Block>

        <Block title="Why it is different">
          <p>
            Trading apps show you prices. Lightout adds a measured answer to a question they do not: what did selling on
            Sunday cost before?
          </p>
        </Block>

        <Block title="Who made it">
          <p>
            Built by Sejiro, a data analyst in Nigeria, for the Long Tail hackathon (CoinGecko API x Superteam). Price data
            from CoinGecko. Code is{" "}
            <a href="https://github.com/sejiro17/lightout" target="_blank" rel="noopener noreferrer" className={linkCls}>open</a>.
          </p>
        </Block>
      </div>
    </article>
  );
}
