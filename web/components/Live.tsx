import { AssetCard } from "@/components/AssetCard";
import { AutoRefresh } from "@/components/AutoRefresh";
import { Hero } from "@/components/Hero";
import { Lamp } from "@/components/Lamp";
import { ASSETS, HEADLINES, STATUS_LABEL, STATUS_LINES } from "@/lib/content";
import { getLive } from "@/lib/live";
import { formatClose } from "@/lib/market";

const copy = { headlines: HEADLINES, lines: STATUS_LINES, labels: STATUS_LABEL };

export function Unavailable() {
  return (
    <p role="status" className="rounded-2xl border border-line px-5 py-4 font-mono text-xs text-muted">
      Live data temporarily unavailable. Prices will reappear here as soon as the source responds.
    </p>
  );
}

/** Home page: everything that depends on the current time and live prices. */
export async function HomeLive() {
  const live = await getLive();
  const closeLabel = formatClose(live.state.lastClose);
  return (
    <>
      <Hero initial={live.state} copy={copy} />
      <section className="mt-20" aria-labelledby="assets-title">
        <div className="mb-6 flex flex-wrap items-baseline justify-between gap-2 border-b border-line pb-4">
          <h2 id="assets-title" className="font-serif text-3xl">Tokenized stocks</h2>
          <p className="font-mono text-[11px] text-muted">Change since each token&rsquo;s own last official close</p>
        </div>
        {!live.pricesOk ? <div className="mb-6"><Unavailable /></div> : null}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {live.assets.map((a) => <AssetCard key={a.coinId} asset={a} status={live.state.status} closeLabel={closeLabel} />)}
        </div>
      </section>
      <AutoRefresh />
    </>
  );
}

/** Shown while live data loads: the lamp switched off and quiet placeholder cards. */
export function HomeSkeleton() {
  return (
    <div aria-busy="true">
      <section data-status="holiday" className="grid items-end gap-10 pt-6 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] md:gap-16 md:pt-12">
        <div className="mx-auto w-40 sm:w-48 md:w-60"><Lamp className="w-full" /></div>
        <div className="pb-2">
          <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-muted">Checking the market</p>
          <div className="mt-5 h-14 max-w-md rounded bg-[#121212] md:h-20" />
          <div className="mt-10 h-28 border-t border-line" />
        </div>
      </section>
      <div className="mt-20 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {ASSETS.map((a) => <div key={a.coinId} className="h-40 rounded-2xl border border-line bg-[#0c0c0c]" />)}
      </div>
    </div>
  );
}
