import { card } from "@/lib/og";
import { ASSETS, findAsset } from "@/lib/content";

export const alt = "Lightout: a tokenized stock when Wall Street is closed";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export function generateStaticParams() {
  return ASSETS.map((a) => ({ symbol: a.symbol }));
}

export default async function Image({ params }: { params: Promise<{ symbol: string }> }) {
  const asset = findAsset((await params).symbol);
  return card({
    headline: asset ? `${asset.symbol} · ${asset.name}` : "Lightout",
    headlineSize: 84,
    sub: "What happens when Wall Street is closed",
    small: asset ? `Tokenized ${asset.type === "etf" ? "ETF" : "stock"} on Solana` : "Tokenized stocks on Solana",
  });
}
