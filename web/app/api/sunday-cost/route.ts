import { NextResponse, type NextRequest } from "next/server";
import { ASSETS } from "@/lib/content";
import { sellImpact, TRADE_SIZES } from "@/lib/jupiter";

// The Sunday check's live sell impact for one stock and amount: Jupiter's sell price impact (lib/jupiter.ts, sellImpact),
// from quotes at most 10 minutes old or one capped refresh. Only the 14 stocks and the two trade sizes are accepted.

const STOCKS = ASSETS.filter((a) => a.type === "stock");
const ALL_MINTS = ASSETS.map((a) => a.mint); // the same list the token pages pass, so the price call is shared

export async function GET(request: NextRequest) {
  const symbol = request.nextUrl.searchParams.get("symbol");
  const usd = Number(request.nextUrl.searchParams.get("usd"));
  const asset = STOCKS.find((a) => a.symbol === symbol);
  if (!asset || !(TRADE_SIZES as readonly number[]).includes(usd)) {
    return NextResponse.json({ error: "Unknown stock or amount" }, { status: 400 });
  }
  return NextResponse.json(await sellImpact(asset.mint, usd, ALL_MINTS), { headers: { "cache-control": "no-store" } });
}
