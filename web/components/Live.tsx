import Link from "next/link";
import { AssetCard, AssetRow, changeText, toneOf } from "@/components/AssetCard";
import { AutoRefresh } from "@/components/AutoRefresh";
import { DelayNote } from "@/components/DelayNote";
import { Hero, HeroFrame } from "@/components/Hero";
import { TickerShell } from "@/components/Motion";
import { ASSETS, ATTRIBUTION, HEADLINES, STATUS_LABEL, STATUS_LINES } from "@/lib/content";
import { getLive } from "@/lib/live";
import { formatClose } from "@/lib/market";

const copy = { headlines: HEADLINES, lines: STATUS_LINES, labels: STATUS_LABEL };

/** Shown only when prices come from CoinGecko's free Demo API, which the site refreshes every 10 minutes. */
export function DemoNote({ className = "" }: { className?: string }) {
  return <p className={`font-mono text-[11px] text-muted ${className}`}>Prices update every 10 minutes.</p>;
}

export function Unavailable() {
  return (
    <p role="status" className="rounded-2xl border border-line bg-[#0c0c0c] px-5 py-4 font-mono text-xs text-muted">
      Live prices unavailable right now. They will appear here as soon as the source responds.
    </p>
  );
}

/** Lamp, status headline and clocks. */
export async function HeroLive() {
  const live = await getLive();
  return <Hero initial={live.state} copy={copy} />;
}

/** The token list: cards from 768px up, compact rows on phones. */
export async function AssetListLive() {
  const live = await getLive();
  const { status, lastClose } = live.state;
  return (
    <section id="tokens" className="mt-14 scroll-mt-6 md:mt-20" aria-labelledby="assets-title">
      <div className="mb-2 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-b border-line pb-4 md:mb-6">
        <h2 id="assets-title" className="font-serif text-3xl">Tokenized stocks</h2>
        <p className="tabular font-mono text-[11px] text-muted">Change since the last official close: {formatClose(lastClose)}</p>
      </div>
      {!live.pricesOk ? <div className="my-4 md:mb-6 md:mt-0"><Unavailable /></div> : null}
      {live.delayedAt !== null ? <DelayNote label="Prices delayed" at={live.delayedAt} className="my-3 md:-mt-3 md:mb-5" /> : null}
      {live.demo && live.pricesOk ? <DemoNote className="my-3 md:-mt-3 md:mb-5" /> : null}
      <ul className="md:hidden">
        {live.assets.map((a) => <AssetRow key={a.coinId} asset={a} status={status} commonClose={lastClose} />)}
      </ul>
      <div className="hidden gap-4 md:grid md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {live.assets.map((a) => <AssetCard key={a.coinId} asset={a} status={status} commonClose={lastClose} />)}
      </div>
      <p className="mt-4 font-mono text-[10.5px] text-muted">
        Data provided by{" "}
        <a href={ATTRIBUTION.coingecko} target="_blank" rel="noopener noreferrer"
          className="text-fg underline decoration-line underline-offset-4 transition-colors hover:decoration-lilac">CoinGecko</a>
      </p>
      <AutoRefresh />
    </section>
  );
}

/**
 * Ticker under the header: every token with its change since the last official close. Same request-cached data as the
 * hero and the list (getLive), so it makes no extra API calls. The list is drawn twice for a seamless loop; the copy is
 * hidden from screen readers and the keyboard. With reduced motion it does not move and can be scrolled by hand.
 */
export async function TickerLive() {
  const live = await getLive();
  if (!live.pricesOk) {
    // Nothing to show: a still strip with the same calm message as the list, rather than sixteen scrolling dashes.
    return (
      <div className="ticker ticker-still" role="status">
        <p className="ticker-message">Live prices unavailable right now</p>
      </div>
    );
  }
  const items = (copy: boolean) => (
    <ul className="ticker-list" aria-hidden={copy || undefined}>
      {live.assets.map((a) => (
        <li key={a.coinId}>
          <Link href={`/stock/${a.symbol}`} tabIndex={copy ? -1 : undefined} className="ticker-item">
            <span className="text-fg">{a.symbol}</span>
            <span className={`tabular ${toneOf(a.change)}`}>{a.change === null ? "—" : changeText(a.change)}</span>
          </Link>
        </li>
      ))}
      {/* the data credit, once per loop */}
      <li>
        <a href={ATTRIBUTION.coingecko} target="_blank" rel="noopener noreferrer" tabIndex={copy ? -1 : undefined}
          className="ticker-item text-muted transition-colors hover:text-fg">
          Source: CoinGecko
        </a>
      </li>
    </ul>
  );
  return (
    <>
      <TickerShell label="Change since the last official close, all tokens">
        <div className="ticker-track">
          {items(false)}
          {items(true)}
        </div>
      </TickerShell>
      {live.delayedAt !== null ? <DelayNote label="Prices delayed" at={live.delayedAt} className="-mt-2 mb-4" /> : null}
    </>
  );
}

export function TickerSkeleton() {
  return <div className="ticker" aria-busy="true" />;
}

/** Placeholders while live data loads: the lamp switched off, then quiet rows or cards. */
export function HeroSkeleton() {
  return (
    <HeroFrame status="holiday" label="Checking the market">
      <div className="mt-4 h-12 max-w-md rounded bg-[#121212] md:mt-5 md:h-20" />
      <div className="mt-6 h-24 border-t border-line md:mt-10 md:h-28" />
    </HeroFrame>
  );
}

export function ListSkeleton() {
  return (
    <div className="mt-14 md:mt-20" aria-busy="true">
      <div className="h-12 border-b border-line" />
      <ul className="md:hidden">{ASSETS.map((a) => <li key={a.coinId} className="h-[62px] border-b border-line" />)}</ul>
      <div className="mt-6 hidden gap-4 md:grid md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {ASSETS.map((a) => <div key={a.coinId} className="h-40 rounded-2xl border border-line bg-[#0c0c0c]" />)}
      </div>
    </div>
  );
}
