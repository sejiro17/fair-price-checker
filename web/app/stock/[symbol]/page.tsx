import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Fragment, Suspense, type ReactNode } from "react";
import { changeText, EtfPill, money, toneOf } from "@/components/AssetCard";
import { AutoRefresh } from "@/components/AutoRefresh";
import { CopyButton } from "@/components/CopyButton";
import { DelayNote } from "@/components/DelayNote";
import { Flash, Reveal } from "@/components/Motion";
import { DemoNote, Unavailable } from "@/components/Live";
import { getPools } from "@/lib/coingecko";
import {
  ASSETS, ATTRIBUTION, findAsset, LINKS, STATUS_LABEL, STATUS_LINES, WEEKEND_VOLUME, weekendLine, type Asset,
} from "@/lib/content";
import { getCosts } from "@/lib/jupiter";
import { pageMeta } from "@/lib/meta";
import { getLive } from "@/lib/live";
import { formatClose } from "@/lib/market";
import { PastWeekends } from "@/components/charts";
import { pastWeekends, RESEARCH_PERIOD, WEEKEND_NOTES } from "@/lib/research";

export function generateStaticParams() {
  return ASSETS.map((a) => ({ symbol: a.symbol }));
}

export async function generateMetadata({ params }: PageProps<"/stock/[symbol]">): Promise<Metadata> {
  const asset = findAsset((await params).symbol);
  if (!asset) notFound(); // unknown token: the root not-found page, with its own title
  const kind = asset.type === "etf" ? "ETF" : "stock";
  return pageMeta({
    title: `${asset.symbol} · Lightout`,
    description: `${asset.name} (${asset.ticker}) as a tokenized ${kind} on Solana: live price, cost to trade and past weekends while Wall Street was closed.`,
    path: `/stock/${asset.symbol}`,
  });
}

const usdShort = (x: number) =>
  x >= 1e6 ? `$${(x / 1e6).toFixed(2)}M` : x >= 1e3 ? `$${(x / 1e3).toFixed(1)}K` : `$${x.toFixed(0)}`;
/** Price impact: an impact that rounds to 0.00% is shown as "<0.01%". */
const pctImpact = (x: number | null) =>
  x === null ? "—" : Math.abs(x) < 0.005 ? "<0.01%" : `${x < 0 ? "−" : ""}${Math.abs(x).toFixed(2)}%`;
/** A comparison, not a cost: always signed, so "−0.38%" reads as "below that price". */
const pctVs = (x: number | null) => (x === null ? "—" : `${x > 0.005 ? "+" : x < -0.005 ? "−" : ""}${Math.abs(x).toFixed(2)}%`);
const shortMint = (m: string) => `${m.slice(0, 4)}…${m.slice(-4)}`;

function Section({ title, kicker, children }: { title: ReactNode; kicker?: string; children: ReactNode }) {
  return (
    <section className="mt-12 md:mt-16">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-b border-line pb-3">
        <h2 className="font-serif text-2xl md:text-3xl">{title}</h2>
        {kicker ? <p className="font-mono text-[11px] text-muted">{kicker}</p> : null}
      </div>
      {children}
    </section>
  );
}

function Attribution({ children }: { children: ReactNode }) {
  return <p className="mt-3 font-mono text-[10.5px] text-muted">{children}</p>;
}

const linkCls = "text-fg underline decoration-line underline-offset-4 transition-colors hover:decoration-lilac";

/** Header: live price, change since the token's own last official close, status context line, weekend line. */
async function HeaderLive({ asset }: { asset: Asset }) {
  const live = await getLive([asset]);
  const a = live.assets[0];
  const { status, lastClose } = live.state;
  const statusLine = STATUS_LINES[status];
  const line = status === "weekend" ? weekendLine(a, a.change) : null;
  return (
    <div data-status={status}>
      {!live.pricesOk ? <div className="mt-6"><Unavailable /></div> : null}
      <p className="mt-7 font-mono text-[11px] uppercase tracking-[0.14em] text-muted">Price across venues &middot; CoinGecko</p>
      <p className="tabular mt-2 font-mono text-5xl leading-none tracking-tight sm:text-6xl"><Flash value={a.price}>{a.price === null ? "—" : money(a.price)}</Flash></p>
      {live.delayedAt !== null ? <DelayNote label="Prices delayed" at={live.delayedAt} className="mt-2" /> : null}
      {live.demo && live.pricesOk ? <DemoNote className="mt-2" /> : null}
      <p className="mt-3 font-mono text-xs text-muted">
        <span className={`tabular text-base ${toneOf(a.change)}`}>{a.change === null ? "—" : changeText(a.change)}</span>{" "}
        {a.change === null && a.price !== null ? "last close unavailable" : `since ${formatClose(lastClose)}`}
      </p>
      <Attribution>
        Data provided by <a href={ATTRIBUTION.coingecko} target="_blank" rel="noopener noreferrer" className={linkCls}>CoinGecko</a>
      </Attribution>

      <div className="mt-8 border-t border-line pt-5">
        <p className="flex items-center gap-2.5 font-mono text-[11px] uppercase tracking-[0.18em] text-muted">
          <span className="status-dot inline-block h-1.5 w-1.5 rounded-full" />
          {STATUS_LABEL[status]}
        </p>
        {statusLine ? <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-muted">{statusLine}</p> : null}
        {line ? (
          <div className="mt-4 max-w-xl">
            <p className={`text-[15px] leading-relaxed ${line.kind === "small" ? "text-muted" : "text-fg"}`}>{line.text}</p>
            {line.detail ? <p className="tabular mt-2 font-mono text-[11px] leading-relaxed text-muted">{line.detail}</p> : null}
          </div>
        ) : null}
      </div>
      <AutoRefresh />
    </div>
  );
}

/** Price impact, before fees: Jupiter's price impact for $100 and $1,000, buy and sell, each with its quote vs Jupiter's price. */
async function CostsLive({ asset }: { asset: Asset }) {
  const result = await getCosts(asset.mint, ASSETS.map((a) => a.mint));
  if (!result) {
    return (
      <p role="status" className="mt-4 rounded-2xl border border-line bg-[#0c0c0c] px-5 py-4 font-mono text-xs text-muted">
        Trading costs unavailable right now. They will appear here as soon as Jupiter responds.
      </p>
    );
  }
  const data = result.value;
  return (
    <>
      <div className="mt-4 overflow-hidden rounded-2xl border border-line">
        <table className="w-full font-mono text-sm">
          <thead>
            <tr className="border-b border-line text-left text-[11px] uppercase tracking-[0.14em] text-muted">
              <th className="px-4 py-3 font-normal sm:px-6">Trade size</th>
              <th className="px-4 py-3 text-right font-normal sm:px-6">Buy</th>
              <th className="px-4 py-3 text-right font-normal sm:px-6">Sell</th>
            </tr>
          </thead>
          <tbody>
            {data.costs.map((c) => (
              <Fragment key={c.usd}>
                <tr>
                  <td className="tabular px-4 pt-4 text-fg sm:px-6">{money(c.usd).replace(".00", "")}</td>
                  <td className="tabular px-4 pt-4 text-right text-fg sm:px-6">{pctImpact(c.buyImpactPct ?? null)}</td>
                  <td className="tabular px-4 pt-4 text-right text-fg sm:px-6">{pctImpact(c.sellImpactPct ?? null)}</td>
                </tr>
                <tr className="border-b border-line text-[11px] text-muted last:border-b-0">
                  <td className="px-4 pb-4 pt-1 sm:px-6">vs Jupiter price</td>
                  <td className="tabular px-4 pb-4 pt-1 text-right sm:px-6">{pctVs(c.buyPct)}</td>
                  <td className="tabular px-4 pb-4 pt-1 text-right sm:px-6">{pctVs(c.sellPct)}</td>
                </tr>
              </Fragment>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-4 font-mono text-[11px] uppercase tracking-[0.14em] text-muted">
        {result.delayed ? "Solana price" : "Live Solana price"} &middot; Jupiter <span className="tabular ml-1 normal-case tracking-normal text-fg">{money(data.price)}</span>
      </p>
      {result.delayed ? <DelayNote label="Quotes delayed" at={result.fetchedAt} className="mt-1" /> : null}
      <p className="mt-2 max-w-2xl text-[13px] leading-relaxed text-muted">
        Buy and sell are Jupiter&rsquo;s price impact; vs Jupiter price compares each quote with the price above, so it can be negative.
      </p>
    </>
  );
}

/** Top Solana pools for the token, from CoinGecko's on-chain endpoints. */
async function PoolsLive({ asset }: { asset: Asset }) {
  const result = await getPools(asset.mint);
  const pools = result?.value ?? null;
  return (
    <>
      {result?.delayed ? <DelayNote label="Pool data delayed" at={result.fetchedAt} className="mt-3" /> : null}
      {pools === null ? (
        <p role="status" className="mt-4 rounded-2xl border border-line bg-[#0c0c0c] px-5 py-4 font-mono text-xs text-muted">
          On-chain market data unavailable right now.
        </p>
      ) : pools.length === 0 ? (
        <p className="mt-4 font-mono text-xs text-muted">No Solana pools against USDC, USDT or SOL found for this token.</p>
      ) : (
        <ul className="mt-1">
          <li className="hidden grid-cols-[minmax(0,1.3fr)_minmax(0,1.6fr)_minmax(0,1fr)_minmax(0,1fr)] gap-4 border-b border-line py-3 font-mono text-[11px] uppercase tracking-[0.14em] text-muted md:grid">
            <span>DEX</span><span>Pair</span><span className="text-right">Liquidity</span><span className="text-right">24h volume</span>
          </li>
          {pools.map((p) => (
            <li key={p.address} className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-4 gap-y-0.5 border-b border-line py-3.5 md:grid-cols-[minmax(0,1.3fr)_minmax(0,1.6fr)_minmax(0,1fr)_minmax(0,1fr)] md:items-center">
              <span className="truncate text-sm text-fg">{p.dex}</span>
              <span className="tabular text-right font-mono text-sm text-fg md:order-3">{usdShort(p.liquidityUsd)}</span>
              <span className="truncate font-mono text-xs text-muted md:order-2 md:text-sm md:text-fg">{p.pair}</span>
              <span className="tabular text-right font-mono text-xs text-muted md:order-4 md:text-sm md:text-fg">
                <span className="md:hidden">24h vol </span>{usdShort(p.volume24hUsd)}
              </span>
            </li>
          ))}
        </ul>
      )}
      <Attribution>
        On-chain data provided by <a href={ATTRIBUTION.geckoterminal} target="_blank" rel="noopener noreferrer" className={linkCls}>GeckoTerminal</a>
        {" · "}pools paired with USDC, USDT or SOL, by liquidity; updated every 5 minutes
      </Attribution>
    </>
  );
}

/** The token's own past weekends (frozen research data, percentages only), most recent first. */
function PastWeekendsBlock({ asset }: { asset: Asset }) {
  const rows = pastWeekends(asset.symbol, 20);
  if (rows.length === 0) return <p className="mt-4 font-mono text-xs text-muted">No weekends for this token in the research period.</p>;
  return (
    <>
      <p className="mt-4 max-w-2xl text-[13px] leading-relaxed text-muted">
        Each row: the token&rsquo;s move from Friday&rsquo;s close to Sunday 20:00 UTC, and where it stood 30 minutes after
        Monday&rsquo;s open, both against Friday&rsquo;s close. The {rows.length} most recent weekends in the research, newest first.
      </p>
      <Reveal className="mt-3 overflow-x-auto" role="region" aria-label={`Past weekends for ${asset.symbol}`}>
        <PastWeekends rows={rows} notes={WEEKEND_NOTES[asset.symbol]} />
      </Reveal>
      <p className="mt-3 text-[13px] leading-relaxed text-muted">
        {asset.type === "etf"
          ? "Shown for reference only. No weekend finding is claimed for ETFs."
          : "Individual weekends vary; the finding is about averages across 14 stocks."}
      </p>
    </>
  );
}

/** Weekend volume fact (liquidity_check.md). Volume only: it says nothing about weekend trading costs. */
function WeekendVolume({ asset }: { asset: Asset }) {
  const v = WEEKEND_VOLUME;
  const pct = (x: number) => `${Math.round(x * 100)}%`;
  const own = v.ratios[asset.symbol];
  const checked = Object.keys(v.ratios).join(", ");
  return (
  <>
    <div className="mt-4 rounded-2xl border border-line bg-[#0c0c0c] p-5 sm:p-6">
      <p className="text-[15px] leading-relaxed text-fg">
        In the Solana pools we checked, weekend hourly trading volume has run at roughly a quarter to a third of weekday levels.
      </p>
      <p className="tabular mt-3 font-mono text-[11px] leading-relaxed text-muted">
        Median weekend hourly volume {pct(v.low)} to {pct(v.high)} of weekday &middot; the 5 xStocks pools checked ({checked}),
        biggest Solana pool for each, to {v.window_end}
        {own !== undefined ? <> &middot; {asset.symbol}: {pct(own)}</> : <> &middot; {asset.symbol} was not among them</>}
      </p>
      <p className="mt-3 text-[13px] leading-relaxed text-muted">
        This is trading volume, not cost. Whether trading costs more on weekends has not been settled yet.
      </p>
    </div>
    <Attribution>
      On-chain data provided by <a href={ATTRIBUTION.geckoterminal} target="_blank" rel="noopener noreferrer" className={linkCls}>GeckoTerminal</a>
    </Attribution>
  </>
  );
}

function SolanaLinks({ asset }: { asset: Asset }) {
  const swap = LINKS.jupiterSwap;
  return (
    <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-center sm:gap-6">
      <div className="flex items-center gap-3">
        <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-muted">Mint</span>
        <span className="tabular font-mono text-sm text-fg" title={asset.mint}>{shortMint(asset.mint)}</span>
        <CopyButton text={asset.mint} />
      </div>
      <a href={LINKS.explorer(asset.mint)} target="_blank" rel="noopener noreferrer" className={`font-mono text-xs ${linkCls}`}>
        View on Solana Explorer &#8599;
      </a>
      <a href={swap(asset.mint)} target="_blank" rel="noopener noreferrer" className={`font-mono text-xs ${linkCls}`}>
        Trade on Jupiter &#8599;
      </a>
    </div>
  );
}

const box = (h: string) => <div className={`mt-4 ${h} rounded-2xl border border-line bg-[#0c0c0c]`} aria-busy="true" />;

async function StockBody({ params }: { params: PageProps<"/stock/[symbol]">["params"] }) {
  const asset = findAsset((await params).symbol);
  if (!asset) notFound();
  return (
    <>
      <div className="mt-8 flex flex-wrap items-center gap-3">
        <h1 className="font-serif text-5xl leading-none sm:text-6xl">{asset.symbol}</h1>
        {asset.type === "etf" ? <EtfPill /> : null}
      </div>
      <p className="mt-2 text-muted">{asset.name} &middot; tokenized {asset.type === "etf" ? "ETF" : "stock"} ({asset.ticker})</p>

      <Suspense fallback={box("h-56")}><HeaderLive asset={asset} /></Suspense>

      <Section title={<>Price impact, before fees <span className="font-mono text-xs tracking-normal text-muted md:text-sm">&middot; estimated by Jupiter</span></>} kicker="Solana · USDC">
        <Suspense fallback={box("h-40")}><CostsLive asset={asset} /></Suspense>
      </Section>

      <Section title="Solana on-chain market" kicker="Top pools">
        <Suspense fallback={box("h-56")}><PoolsLive asset={asset} /></Suspense>
      </Section>

      <Section title={`Past weekends for ${asset.symbol}`} kicker={RESEARCH_PERIOD}>
        <PastWeekendsBlock asset={asset} />
      </Section>

      <Section title="Weekend liquidity">
        <WeekendVolume asset={asset} />
      </Section>

      <Section title="On Solana">
        <SolanaLinks asset={asset} />
      </Section>
    </>
  );
}

export default function StockPage({ params }: PageProps<"/stock/[symbol]">) {
  return (
    <article className="pt-6 md:pt-10">
      <Link href="/" className="font-mono text-[11px] uppercase tracking-[0.16em] text-muted transition-colors hover:text-lilac">&larr; All tokens</Link>
      <Suspense fallback={box("h-64")}>
        <StockBody params={params} />
      </Suspense>
    </article>
  );
}
