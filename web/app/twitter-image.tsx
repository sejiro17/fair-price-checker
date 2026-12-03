import { card } from "@/lib/og";
import { FINDINGS, LINES } from "@/lib/content";

export const alt = "Lightout: what happened to tokenized stock prices while Wall Street was closed";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const headline = LINES.card_drop.charAt(0).toUpperCase() + LINES.card_drop.slice(1);

export default function Image() {
  return card({ headline, small: `Tokenized stocks on Solana · ${FINDINGS.period}` });
}
