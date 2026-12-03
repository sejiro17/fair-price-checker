"use client";

import { useSyncExternalStore } from "react";

const noop = () => () => {};
const serverNull = () => null;

/**
 * "Prices delayed · last updated HH:MM" in the visitor's own time zone. The time is formatted in the browser only:
 * the server and the first browser render both show the note without a time, so there is no hydration mismatch.
 */
export function DelayNote({ label, at, className = "" }: { label: string; at: number; className?: string }) {
  const time = useSyncExternalStore(
    noop,
    () => new Intl.DateTimeFormat(undefined, { hour: "2-digit", minute: "2-digit" }).format(new Date(at)),
    serverNull,
  );
  return (
    <p role="status" className={`font-mono text-[11px] text-muted ${className}`}>
      {label}
      {time ? <> &middot; last updated <span className="tabular">{time}</span></> : null}
    </p>
  );
}
