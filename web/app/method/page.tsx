import Link from "next/link";
import { FINDINGS } from "@/lib/content";
import { pageMeta } from "@/lib/meta";
import { RESEARCH_PERIOD } from "@/lib/research";

export const metadata = pageMeta({
  title: "Method · Lightout",
  description: "The data, rules and checks behind every historical number on Lightout.",
  path: "/method",
});

const pct = (x: number, dp = 2) => `${(x * 100).toFixed(dp)}%`;

function Block({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="grid gap-3 border-t border-line py-8 md:grid-cols-[minmax(0,3fr)_minmax(0,8fr)] md:gap-10 md:py-10">
      <h2 className="font-serif text-2xl leading-tight md:text-[1.7rem]">{title}</h2>
      <div className="space-y-4 text-[15px] leading-relaxed text-muted [&_strong]:font-normal [&_strong]:text-fg">{children}</div>
    </section>
  );
}

const Code = ({ children }: { children: React.ReactNode }) => (
  <code className="rounded bg-[#141414] px-1.5 py-0.5 font-mono text-[12.5px] text-fg/90">{children}</code>
);

export default function MethodPage() {
  const F = FINDINGS;
  const v = F.validation;
  const test = F.drop_split.test;
  const oc = F.official_check;
  return (
    <article className="pt-10 md:pt-16">
      <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-muted">Method &middot; {RESEARCH_PERIOD}</p>
      <h1 className="mt-5 max-w-3xl font-serif text-[2.6rem] leading-[1.05] sm:text-6xl">How the numbers are made.</h1>
      <p className="mt-6 max-w-2xl text-[16px] leading-relaxed text-muted">
        A plain account of the data, the rules and the checks behind every historical number on Lightout. The live prices,
        pools and trading costs on the site are separate, and are labelled with their sources where they appear.
      </p>

      <div className="mt-12">
        <Block title="Data">
          <p>
            <strong>17 tokenized assets were downloaded and 16 analysed</strong>: 14 stocks and 2 ETFs (SPYx and QQQx), all
            xStocks tokens with a Solana address. PFEx was excluded because of gaps in its data. The headline uses the
            14 stocks only.
          </p>
          <p>
            <strong>Hourly token prices, {RESEARCH_PERIOD}</strong>, from CoinGecko (<Code>/coins/&#123;id&#125;/market_chart/range</Code>,
            hourly). This is CoinGecko&rsquo;s price for the token, combined across all blockchains and venues. The tokens were
            chosen with <Code>/coins/markets</Code> and <Code>/coins/list</Code>.
          </p>
          <p>
            <strong>Solana pools</strong> come from CoinGecko&rsquo;s on-chain data (GeckoTerminal): <Code>/onchain/networks/solana/tokens/&#123;address&#125;/pools</Code> and
            hourly pool candles. <strong>Trading-cost quotes</strong> come from Jupiter&rsquo;s public quote API.
          </p>
        </Block>

        <Block title="Three prices">
          <p>Each weekend is measured with three token prices:</p>
          <ul className="space-y-3">
            <li><strong>F, the Friday close:</strong> the token&rsquo;s price at the hour of the official close, 4 p.m. New York time (1 p.m. on early-close days). If Friday is a market holiday, Thursday&rsquo;s close is used.</li>
            <li><strong>W, the weekend price:</strong> the token&rsquo;s price at Sunday 20:00 UTC.</li>
            <li><strong>M, Monday morning:</strong> the token&rsquo;s price at 10 a.m. New York time, 30 minutes after the open. If Monday is a holiday, the next trading day is used.</li>
          </ul>
          <p>
            The weekend move is W compared with F. The Monday gap is M compared with F. Every percentage is measured against
            the token&rsquo;s own Friday close, never against the real share price. Weeknights use the same idea: the close,
            midnight New York time, and 30 minutes after the next open.
          </p>
        </Block>

        <Block title="Cleaning">
          <p>
            <strong>Missing hours are left missing</strong>, never filled in. If any of the three prices is missing, that
            weekend is skipped for that token.
          </p>
          <p>
            <strong>Spikes:</strong> an hour more than 15% away from the median of the 3 hours before and 3 hours after, that
            returns to within 5% of it within 2 hours, is treated as a data error and not used.
          </p>
          <p>
            <strong>Burn-in:</strong> the first 14 days after each token&rsquo;s launch, and after any gap in its data longer
            than 7 days, are left out.
          </p>
          <p>
            <strong>Market calendar:</strong> US market holidays and early closes follow the NYSE calendar, converted to UTC
            with New York&rsquo;s daylight-saving rules.
          </p>
        </Block>

        <Block title="Written down first">
          <p>
            The measures that decide what the site says were written into the analysis plan and committed before they were
            run. The weekend measures were written after an earlier version of the analysis had been seen, and the plan
            records what was known at that point. The weeknight comparison was written and committed before any weeknight
            number was computed.
          </p>
          <p>
            The 95% ranges come from a bootstrap that resamples whole weekends (5,000 resamples), so that all tokens moving
            together on the same weekend are not counted as independent evidence.
          </p>
        </Block>

        <Block title="Validation">
          <p>
            We checked the token price at the official close hour against official closing prices for TSLA, NVDA, AAPL,
            MSTR and SPY, {v.asset_days.toLocaleString("en-US")} asset-days in all (one asset on one trading day): the <strong>median gap was {pct(v.median_abs_close_gap)}</strong> (95th
            percentile {pct(v.p95_abs_close_gap)}). The pass rule was set before the check.
          </p>
          <p>
            Rerunning the headline with official closing and opening prices on the {oc.stocks.length} stocks we could check gave{" "}
            <strong>{pct(oc.token)} with token prices and {pct(oc.official)} with official prices</strong>. These {oc.stocks.length} stocks
            supply {oc.n} of the headline&rsquo;s {oc.of} stock-weekends, so this is a sanity check, not new proof.
          </p>
        </Block>

        {/* Sources: data_check_nov2026.md (cases, verdicts, slope range across checks) and results/sensitivity_stale.md. */}
        <Block title="Data checks">
          <p>
            Every weekend or weeknight move larger than 15%, 7 in all, was checked against independent sources: official
            prices where we have them, the token&rsquo;s main Solana pool, and news. <strong>4 were real moves</strong>,
            including the NVDAx weekend of 21 Nov 2026, verified against official NVDA prices. 1 was a data error already
            removed by the spike rule. 1 was a stale price (AMDx, Feb 2026) that has no effect on the published numbers.
            1 weekend (AMDx, May 2026) had very thin trading in a new pool.
          </p>
          <p>The results were then re-run several times, leaving different cases out each time:</p>
          <ul className="list-disc space-y-3 pl-5 marker:text-line">
            <li>The seller headline is unchanged in every check: {pct(F.weekend_drop.estimate)}.</li>
            <li>The weekend slope stays between 0.42 and 0.55 in every check (published: {F.weekend_slope.estimate.toFixed(2)}).</li>
            <li>
              The rally result depends on one extreme but real weekend (NVDAx, 21 Nov 2026). Without it, the range would
              no longer include zero. It stays in the data.
            </li>
            <li>
              A stale-price check, written down before it was run, left out 18 cases where the price repeated exactly for
              hours (all GMEx, late 2025). Every published estimate and range stayed the same.
            </li>
          </ul>
        </Block>

        <Block title="Limits">
          <ul className="list-disc space-y-3 pl-5 marker:text-line">
            <li>These are token prices, not stock-market prices. &ldquo;30 minutes after Monday&rsquo;s open&rdquo; is the token&rsquo;s price at that time, not the official opening price.</li>
            <li>Token prices may include reinvested dividends, so they can differ from the share price.</li>
            <li>The results are averages, not a promise. Individual weekends vary widely.</li>
            <li>The headline was measured from Sunday 20:00 UTC only. Selling at other weekend times was not measured.</li>
            <li>
              Recent weekends are too few to confirm the result on their own: from 1 Aug 2026 there are {test.n} stock-weekends
              from {test.periods} weekends, below our minimum of 30 and 8.
            </li>
            <li>One period, {RESEARCH_PERIOD}, in which markets mostly rose. Results may differ in other conditions.</li>
            <li>Fees, spreads and the price impact of the trade itself are not included.</li>
            <li>The research shows that weekend moves fade more than weeknight moves; it does not test why.</li>
          </ul>
        </Block>
      </div>

      <p className="mt-6 font-mono text-xs text-muted">
        <Link href="/finding" className="text-fg underline decoration-line underline-offset-4 hover:decoration-lilac">&larr; Back to the finding</Link>
      </p>
    </article>
  );
}
