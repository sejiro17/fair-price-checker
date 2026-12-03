import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

// Share cards (Open Graph and X large image), 1200 x 630, in the site's own design: dark background, the lit
// lamp, "Lightout" in Instrument Serif and a lilac accent. Generated at build time; no live data on any card.
// Fonts are bundled in web/assets/fonts (SIL Open Font License, licence files alongside).

export const CARD_SIZE = { width: 1200, height: 630 };

const BG = "#0a0a0a";
const FG = "#ededed";
const MUTED = "#8a8a8a";
const LILAC = "#c4b0ff";

const fonts = Promise.all([
  readFile(join(process.cwd(), "assets/fonts/InstrumentSerif-Regular.ttf")),
  readFile(join(process.cwd(), "assets/fonts/JetBrainsMono-Regular.ttf")),
]);

/** The site's lamp drawing (components/Lamp.tsx), lit, with a lilac cone of light. */
function Lamp() {
  return (
    <svg width="240" height="432" viewBox="0 0 200 360" fill="none">
      <defs>
        <linearGradient id="cone" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={LILAC} stopOpacity="0.42" />
          <stop offset="0.6" stopColor={LILAC} stopOpacity="0.1" />
          <stop offset="1" stopColor={LILAC} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d="M128 88h24l46 252H82z" fill="url(#cone)" />
      <g stroke={FG} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M58 346V96c0-26 18-40 44-40h26c8 0 12 4 12 10v4" />
        <path d="M64 346V98" opacity="0.35" />
        <path d="M44 346h34M48 346l4-14h18l4 14" />
        <path d="M54 332v-10h14v10" opacity="0.6" />
        <path d="M136 70h8M128 74h24l10 14h-44z" />
      </g>
      <ellipse cx="140" cy="91" rx="7" ry="3" fill={LILAC} />
    </svg>
  );
}

/** One card: headline (large serif), an optional sub-line (smaller serif) and a small mono line. */
export async function card({ headline, sub, small, headlineSize = 56 }: {
  headline: string; sub?: string; small: string; headlineSize?: number;
}) {
  const [serif, mono] = await fonts;
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%", height: "100%", display: "flex", background: BG, color: FG, padding: "56px 72px 56px 40px",
          backgroundImage: "radial-gradient(circle at 17% 42%, rgba(196,176,255,0.16), rgba(10,10,10,0) 46%)",
        }}
      >
        <div style={{ display: "flex", alignItems: "flex-end", width: 300, height: "100%" }}>
          <Lamp />
        </div>
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", flex: 1, paddingLeft: 24 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <div style={{ width: 10, height: 10, borderRadius: 10, background: LILAC }} />
            <div style={{ fontFamily: "Instrument Serif", fontSize: 46 }}>Lightout</div>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
            <div style={{ fontFamily: "Instrument Serif", fontSize: headlineSize, lineHeight: 1.1 }}>{headline}</div>
            {sub ? <div style={{ fontFamily: "Instrument Serif", fontSize: 40, lineHeight: 1.15, color: MUTED }}>{sub}</div> : null}
          </div>
          <div style={{ display: "flex", fontFamily: "JetBrains Mono", fontSize: 21, color: MUTED, letterSpacing: 0.5 }}>
            <span style={{ color: LILAC, marginRight: 12 }}>&#9679;</span>
            {small}
          </div>
        </div>
      </div>
    ),
    {
      ...CARD_SIZE,
      fonts: [
        { name: "Instrument Serif", data: serif, style: "normal", weight: 400 },
        { name: "JetBrains Mono", data: mono, style: "normal", weight: 400 },
      ],
    },
  );
}
