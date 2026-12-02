"use client";

import { useEffect, useRef, useState, type ComponentProps, type ReactNode } from "react";

/**
 * Plays a chart's entrance animation once, when it scrolls into view. Server and first browser render are identical
 * (fully drawn, no data-reveal attribute), so there is nothing to mismatch. After mount:
 * - already on screen, reduced motion, or no IntersectionObserver: stays static, never hidden;
 * - below the fold: hidden ("armed") while off screen, then "play" once 25% of it is visible.
 * The attribute is set on the DOM node directly; React never renders it, so refreshes leave it alone.
 */
export function Reveal({ children, ...props }: ComponentProps<"div">) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || !("IntersectionObserver" in window) || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let first = true;
    const io = new IntersectionObserver(([entry]) => {
      if (first) {
        first = false;
        if (entry.isIntersecting) io.disconnect(); // visible at load: leave it as it is
        else el.dataset.reveal = "armed";
        return;
      }
      if (entry.isIntersecting) {
        el.dataset.reveal = "play";
        io.disconnect();
      }
    }, { threshold: 0.25 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return <div ref={ref} {...props}>{children}</div>;
}

/**
 * Briefly tints a live price green (up) or coral (down) when a refresh brings a new value. No flash on first render,
 * so the server HTML and the browser's first render match. Uses React's "store the previous value in state" pattern;
 * the key change remounts the span so the CSS animation restarts on every update.
 */
export function Flash({ value, children, className = "" }: { value: number | null; children: ReactNode; className?: string }) {
  const [prev, setPrev] = useState(value);
  const [flash, setFlash] = useState<{ dir: "up" | "down"; n: number } | null>(null);
  if (value !== prev) {
    setPrev(value);
    if (value !== null && prev !== null) setFlash({ dir: value > prev ? "up" : "down", n: (flash?.n ?? 0) + 1 });
  }
  return (
    <span key={flash?.n ?? 0} className={`${className} ${flash ? `flash-${flash.dir}` : ""}`.trim()}>
      {children}
    </span>
  );
}

/**
 * The scrolling ticker's frame. Pauses while hovered or while a token has keyboard focus (CSS). On touch screens it
 * pauses while a finger is on the strip and resumes 2.5 seconds after it lifts, so a token can be read and tapped.
 * A tap on a token follows its link.
 */
export function TickerShell({ children, label }: { children: ReactNode; label: string }) {
  const [held, setHeld] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  // When the page is hidden (e.g. kept in the background after navigating away), drop the pending resume and the pause,
  // so the ticker is moving again when the page comes back.
  useEffect(() => () => {
    window.clearTimeout(timer.current);
    setHeld(false);
  }, []);
  const release = (e: React.PointerEvent) => {
    if (e.pointerType === "mouse") return;
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setHeld(false), 2500);
  };
  return (
    <div
      className="ticker"
      data-paused={held ? "true" : undefined}
      aria-label={label}
      role="region"
      onPointerDown={(e) => {
        if (e.pointerType === "mouse") return;
        window.clearTimeout(timer.current);
        setHeld(true);
      }}
      onPointerUp={release}
      onPointerCancel={release}
    >
      {children}
    </div>
  );
}
