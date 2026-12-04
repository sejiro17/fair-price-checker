"use client";

import { useSyncExternalStore, type ReactNode } from "react";
import { Lamp } from "@/components/Lamp";
import { formatCountdown, marketState, type MarketState, type Status } from "@/lib/market";

type Copy = { headlines: Record<Status, string>; lines: Record<Status, string | null>; labels: Record<Status, string> };

// A once-a-second clock as an external store. The server snapshot is null, so clocks show
// placeholders until the browser takes over (no hydration mismatch).
function subscribe(tick: () => void) {
  const id = setInterval(tick, 1000);
  return () => clearInterval(id);
}
const getSecond = () => Math.floor(Date.now() / 1000) * 1000;
const getZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone;
const noop = () => () => {};
const serverNull = () => null;

const clock = (tz: string, ms: number) =>
  new Intl.DateTimeFormat("en-GB", { timeZone: tz, hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" })
    .format(new Date(ms));

/**
 * Layout shared by the live hero and its loading skeleton. Phones (under 768px): a small lamp, about a sixth of the
 * screen height, and tight spacing, so the status, headline, clocks and the finding question fit on the first screen.
 * Desktop unchanged.
 */
export function HeroFrame({ status, label, children }: { status: Status; label: string; children: ReactNode }) {
  return (
    <section data-status={status} className="relative isolate grid items-end gap-3 pt-1 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] md:gap-16 md:pt-12">
      <div className="hero-glow" aria-hidden="true" />
      <div className="mx-auto aspect-[200/360] h-[16svh] max-h-36 md:h-auto md:max-h-none md:w-60">
        <Lamp className="h-full w-full" />
      </div>
      <div className="pb-2">
        <p className="flex items-center gap-2.5 font-mono text-[11px] uppercase tracking-[0.18em] text-muted">
          <span className="status-dot inline-block h-1.5 w-1.5 rounded-full" />
          {label}
        </p>
        {children}
      </div>
    </section>
  );
}

/** Lamp, status headline and the two clocks. Status is recomputed in the browser every second. */
export function Hero({ initial, copy }: { initial: MarketState; copy: Copy }) {
  const now = useSyncExternalStore<number | null>(subscribe, getSecond, serverNull);
  const zone = useSyncExternalStore<string | null>(noop, getZone, serverNull);

  const state = now === null ? initial : marketState(now);
  const { status } = state;
  const city = zone ? zone.split("/").pop()!.replace(/_/g, " ") : "";
  const countdown = now === null ? "—" : formatCountdown(state.nextChange - now);

  return (
    <HeroFrame status={status} label={copy.labels[status]}>
      <h1 className="mt-2 font-serif text-[2.35rem] leading-[1.02] tracking-[-0.01em] text-fg sm:text-6xl md:mt-5 md:text-7xl">
        {copy.headlines[status]}
      </h1>
      {copy.lines[status] ? (
        <p className="mt-3 max-w-xl text-[14px] leading-relaxed text-muted md:mt-5 md:text-[15px]">{copy.lines[status]}</p>
      ) : null}

      <dl className="mt-4 grid grid-cols-2 border-t border-line font-mono text-sm md:mt-10">
        <div className="border-r border-line py-2 pr-4 md:py-4">
          <dt className="truncate text-[11px] uppercase tracking-[0.14em] text-muted">Your time{city ? ` · ${city}` : ""}</dt>
          <dd className="tabular mt-1 text-base text-fg md:mt-1.5 md:text-lg" suppressHydrationWarning>
            {now === null || !zone ? "--:--:--" : clock(zone, now)}
          </dd>
        </div>
        <div className="py-2 pl-4 md:py-4">
          <dt className="text-[11px] uppercase tracking-[0.14em] text-muted">New York</dt>
          <dd className="tabular mt-1 text-base text-fg md:mt-1.5 md:text-lg" suppressHydrationWarning>
            {now === null ? "--:--:--" : clock("America/New_York", now)}
          </dd>
        </div>
        <div className="col-span-2 border-t border-line py-2 text-[13px] text-muted md:py-4">
          Wall Street {status === "open" ? "closes" : "opens"} in{" "}
          <span className="tabular text-fg" suppressHydrationWarning>{countdown}</span>
          {!state.inCalendar ? <span className="ml-2">(holiday calendar covers 2026–2027 only)</span> : null}
        </div>
      </dl>
    </HeroFrame>
  );
}
