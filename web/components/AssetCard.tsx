import Link from "next/link";
import { Flash } from "@/components/Motion";
import { weekendLine, type WeekendLine } from "@/lib/content";
import type { LiveAsset } from "@/lib/live";
import { formatClose, type Status } from "@/lib/market";

export const money = (x: number) =>
  `$${x.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

// Sign and colour follow the figure as shown (2 decimals), so a change that rounds to 0.00% is neutral.
const shown = (change: number) => Math.round(change * 10_000) / 10_000;

export function changeText(change: number) {
  const c = shown(change);
  const sign = c > 0 ? "+" : c < 0 ? "−" : "";
  return `${sign}${Math.abs(c * 100).toFixed(2)}%`;
}

export const toneOf = (change: number | null) => {
  if (change === null) return "text-muted";
  const c = shown(change);
  return c > 0 ? "text-up" : c < 0 ? "text-coral" : "text-fg"; // green up, coral down; lilac never means up
};

export function EtfPill() {
  return (
    <span className="rounded-full border border-line px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.14em] text-muted">
      ETF
    </span>
  );
}

/** Per-asset note: only when this asset differs from the list's common reference close. */
function closeNote(asset: LiveAsset, commonClose: number): string | null {
  if (asset.price !== null && asset.change === null) return "last close unavailable";
  if (asset.closeAt !== commonClose) return `since ${formatClose(asset.closeAt)}`;
  return null;
}

function Line({ line, compact = false }: { line: WeekendLine; compact?: boolean }) {
  return (
    <>
      <p className={`${compact ? "text-[12.5px]" : "text-[13px]"} leading-snug ${line.kind === "small" ? "text-muted" : "text-fg/90"}`}>
        {line.text}
      </p>
      {line.detail ? <p className="tabular mt-1.5 font-mono text-[10.5px] leading-relaxed text-muted">{line.detail}</p> : null}
    </>
  );
}

type Props = { asset: LiveAsset; status: Status; commonClose: number };

/** Desktop and tablet: a card. */
export function AssetCard({ asset, status, commonClose }: Props) {
  const line = status === "weekend" ? weekendLine(asset, asset.change) : null;
  const note = closeNote(asset, commonClose);
  return (
    <Link
      href={`/stock/${asset.symbol}`}
      className="card-lift group flex flex-col rounded-2xl border border-line bg-[#0c0c0c] p-6 focus-visible:outline focus-visible:outline-1 focus-visible:outline-lilac"
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="font-mono text-sm text-fg">{asset.symbol}</span>
          {asset.type === "etf" ? <EtfPill /> : null}
        </div>
        <span className="truncate text-xs text-muted">{asset.name}</span>
      </div>
      <p className="tabular mt-6 font-mono text-[1.9rem] leading-none tracking-tight text-fg">
        <Flash value={asset.price}>{asset.price === null ? "—" : money(asset.price)}</Flash>
      </p>
      <div className="mt-3 flex flex-wrap items-baseline gap-x-2 gap-y-1 font-mono text-[11px] text-muted">
        <span className={`tabular text-sm ${toneOf(asset.change)}`}>{asset.change === null ? "—" : changeText(asset.change)}</span>
        {note ? <span>{note}</span> : null}
      </div>
      {line ? <div className="mt-5 border-t border-line pt-4"><Line line={line} /></div> : null}
    </Link>
  );
}

/** Phones: one compact row per asset, divided by hairlines. */
export function AssetRow({ asset, status, commonClose }: Props) {
  const line = status === "weekend" ? weekendLine(asset, asset.change) : null;
  const note = closeNote(asset, commonClose);
  return (
    <li className="border-b border-line">
      <Link href={`/stock/${asset.symbol}`} className="row-tap -mx-2 block rounded-lg px-2 py-3.5 focus-visible:outline focus-visible:outline-1 focus-visible:outline-lilac">
        <div className="flex items-center justify-between gap-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="font-mono text-[15px] text-fg">{asset.symbol}</span>
              {asset.type === "etf" ? <EtfPill /> : null}
            </div>
            <p className="mt-0.5 truncate text-xs text-muted">{asset.name}</p>
          </div>
          <div className="shrink-0 text-right font-mono">
            <p className="tabular text-[15px] text-fg"><Flash value={asset.price}>{asset.price === null ? "—" : money(asset.price)}</Flash></p>
            <p className={`tabular mt-0.5 text-xs ${toneOf(asset.change)}`}>{asset.change === null ? "—" : changeText(asset.change)}</p>
          </div>
        </div>
        {note ? <p className="mt-1 text-right font-mono text-[10.5px] text-muted">{note}</p> : null}
        {line ? <div className="mt-2.5"><Line line={line} compact /></div> : null}
      </Link>
    </li>
  );
}
