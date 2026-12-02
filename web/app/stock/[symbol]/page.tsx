import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { changeText, EtfPill, money } from "@/components/AssetCard";
import { AutoRefresh } from "@/components/AutoRefresh";
import { Unavailable } from "@/components/Live";
import { ASSETS, findAsset, STATUS_LABEL, weekendLine, type Asset } from "@/lib/content";
import { getLive } from "@/lib/live";
import { formatClose } from "@/lib/market";

export function generateStaticParams() {
  return ASSETS.map((a) => ({ symbol: a.symbol }));
}

export async function generateMetadata({ params }: PageProps<"/stock/[symbol]">): Promise<Metadata> {
  const asset = findAsset((await params).symbol);
  return { title: asset ? `${asset.symbol} · ${asset.name}` : "Not found" };
}

async function StockLive({ asset }: { asset: Asset }) {
  const live = await getLive([asset]);
  const a = live.assets[0];
  const line = live.state.status === "weekend" ? weekendLine(a, a.change) : null;
  const tone = a.change === null ? "text-muted" : a.change > 0 ? "text-lime" : a.change < 0 ? "text-coral" : "text-fg";
  return (
    <div className="mt-10" data-status={live.state.status}>
      {!live.pricesOk ? <div className="mb-8"><Unavailable /></div> : null}
      <p className="flex items-center gap-2.5 font-mono text-[11px] uppercase tracking-[0.18em] text-muted">
        <span className="status-dot inline-block h-1.5 w-1.5 rounded-full" />
        {STATUS_LABEL[live.state.status]}
      </p>
      <p className="tabular mt-6 font-mono text-5xl tracking-tight sm:text-6xl">{a.price === null ? "—" : money(a.price)}</p>
      <p className="mt-4 font-mono text-xs text-muted">
        <span className={`tabular text-base ${tone}`}>{a.change === null ? "—" : changeText(a.change)}</span>{" "}
        {a.change === null && a.price !== null ? "last close unavailable" : `since ${formatClose(live.state.lastClose)}`}
      </p>
      {line ? (
        <div className="mt-10 max-w-xl border-t border-line pt-5">
          <p className="text-[15px] leading-relaxed">{line.text}</p>
          {line.detail ? <p className="tabular mt-2 font-mono text-[11px] text-muted">{line.detail}</p> : null}
        </div>
      ) : null}
      <AutoRefresh />
    </div>
  );
}

export default function StockPage({ params }: PageProps<"/stock/[symbol]">) {
  return (
    <article className="pt-10">
      <Link href="/" className="font-mono text-[11px] uppercase tracking-[0.16em] text-muted hover:text-fg">&larr; All tokens</Link>
      <Suspense fallback={<div className="mt-8 h-64 rounded-2xl border border-line bg-[#0c0c0c]" aria-busy="true" />}>
        <StockBody params={params} />
      </Suspense>
      <p className="mt-16 font-mono text-[11px] text-muted">A fuller page for each token is coming.</p>
    </article>
  );
}

async function StockBody({ params }: { params: PageProps<"/stock/[symbol]">["params"] }) {
  const asset = findAsset((await params).symbol);
  if (!asset) notFound();
  return (
    <>
      <div className="mt-8 flex flex-wrap items-center gap-3">
        <h1 className="font-serif text-5xl sm:text-6xl">{asset.symbol}</h1>
        {asset.type === "etf" ? <EtfPill /> : null}
      </div>
      <p className="mt-2 text-muted">{asset.name} &middot; tokenized {asset.type === "etf" ? "ETF" : "stock"} ({asset.ticker})</p>
      <Suspense fallback={<div className="mt-10 h-48 rounded-2xl border border-line bg-[#0c0c0c]" aria-busy="true" />}>
        <StockLive asset={asset} />
      </Suspense>
    </>
  );
}
