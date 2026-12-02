import Link from "next/link";
import { weekendLine } from "@/lib/content";
import type { LiveAsset } from "@/lib/live";
import type { Status } from "@/lib/market";

export const money = (x: number) =>
  `$${x.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export function changeText(change: number) {
  const sign = change > 0 ? "+" : change < 0 ? "−" : "";
  return `${sign}${Math.abs(change * 100).toFixed(2)}%`;
}

export function EtfPill() {
  return (
    <span className="rounded-full border border-line px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.14em] text-muted">
      ETF
    </span>
  );
}

export function AssetCard({ asset, status, closeLabel }: { asset: LiveAsset; status: Status; closeLabel: string }) {
  const { change } = asset;
  const line = status === "weekend" ? weekendLine(asset, change) : null;
  const tone = change === null ? "text-muted" : change > 0 ? "text-lime" : change < 0 ? "text-coral" : "text-fg";

  return (
    <Link
      href={`/stock/${asset.symbol}`}
      className="group flex flex-col rounded-2xl border border-line bg-[#0c0c0c] p-5 transition-colors hover:border-[#2e2e2e] focus-visible:outline focus-visible:outline-1 focus-visible:outline-lime sm:p-6"
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="font-mono text-sm text-fg">{asset.symbol}</span>
          {asset.type === "etf" ? <EtfPill /> : null}
        </div>
        <span className="truncate text-xs text-muted">{asset.name}</span>
      </div>

      <p className="tabular mt-6 font-mono text-[1.9rem] leading-none tracking-tight text-fg">
        {asset.price === null ? "—" : money(asset.price)}
      </p>

      <div className="mt-3 flex flex-wrap items-baseline gap-x-2 gap-y-1 font-mono text-[11px] text-muted">
        <span className={`tabular text-sm ${tone}`}>{change === null ? "—" : changeText(change)}</span>
        <span>{change === null && asset.price !== null ? "last close unavailable" : `since ${closeLabel}`}</span>
      </div>

      {line ? (
        <div className="mt-5 border-t border-line pt-4">
          <p className={`text-[13px] leading-snug ${line.kind === "small" ? "text-muted" : "text-fg/90"}`}>{line.text}</p>
          {line.detail ? <p className="tabular mt-2 font-mono text-[10.5px] leading-relaxed text-muted">{line.detail}</p> : null}
        </div>
      ) : null}
    </Link>
  );
}
