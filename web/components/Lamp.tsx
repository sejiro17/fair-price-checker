// A minimal line-drawn street lamp. The glow strength comes from the data-status attribute on a
// parent element (see globals.css), so this component has no state and renders the same everywhere.

export function LampDrawing({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 200 360" className={className} fill="none" aria-hidden="true">
      <g stroke="#EDEDED" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" opacity="0.85">
        {/* pole and arm */}
        <path d="M58 346V96c0-26 18-40 44-40h26c8 0 12 4 12 10v4" />
        <path d="M64 346V98" opacity="0.35" />
        {/* base */}
        <path d="M44 346h34M48 346l4-14h18l4 14" />
        <path d="M54 332v-10h14v10" opacity="0.6" />
        {/* lamp head: cap, shade */}
        <path d="M136 70h8M128 74h24l10 14h-44z" />
      </g>
      <ellipse className="lamp-bulb" cx="140" cy="91" rx="7" ry="3" />
    </svg>
  );
}

/** The hero lamp with its glow. Glow position is set to sit under the lamp head. */
export function Lamp({ className = "" }: { className?: string }) {
  return (
    <div className={`relative aspect-[200/360] ${className}`}>
      <div className="lamp-glow" style={{ left: "18%", width: "104%", top: "24%", height: "96%" }}>
        <div className="cone">
          <div className="grain" />
        </div>
        <div className="halo" style={{ inset: "-13.5% 25% 83.5% 25%" }} />
      </div>
      <LampDrawing className="relative h-full w-full" />
    </div>
  );
}

/** The tiny lit lamp used next to the wordmark. */
export function LogoMark({ className = "h-5 w-auto" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 32" className={className} fill="none" aria-hidden="true">
      <path d="M6 31V9c0-3 2-5 5-5h4c2 0 3 1 3 2.5V8" stroke="#EDEDED" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M3 31h6M13.5 8.5h9l-1.5 3h-6z" stroke="#EDEDED" strokeWidth="1.4" strokeLinejoin="round" />
      <ellipse cx="18" cy="13" rx="2.2" ry="1.1" fill="#C4B0FF" />
      <path d="M15 14.5l-2 6h10l-2-6z" fill="#C4B0FF" opacity="0.18" />
    </svg>
  );
}
