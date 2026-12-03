import { card } from "@/lib/og";
import { FINDINGS } from "@/lib/content";

export const alt = "Lightout: how the numbers are made";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  return card({ headline: "How the numbers are made", headlineSize: 88, small: `Tokenized stocks on Solana · ${FINDINGS.period}` });
}
