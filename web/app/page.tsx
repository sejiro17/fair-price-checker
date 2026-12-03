import { connection } from "next/server";
import { Suspense } from "react";
import { pageMeta } from "@/lib/meta";
import { FindingCard } from "@/components/FindingCard";
import { AssetListLive, HeroLive, HeroSkeleton, ListSkeleton, TickerLive, TickerSkeleton } from "@/components/Live";
import { SundayCheck, type SellCosts } from "@/components/SundayCheck";
import { ASSETS, SELLER } from "@/lib/content";
import { recentSellCosts } from "@/lib/jupiter";

export const metadata = pageMeta({
  title: "Lightout · Tokenized stocks when Wall Street is closed",
  description: "Some US stocks now trade on Solana even when Wall Street is shut, and Lightout checks if selling on Sunday costs you.",
  path: "/",
});

/** Plain-language intro for first-time visitors: static copy, part of the page shell (no live data). */
function Intro() {
  return (
    <p className="max-w-2xl pb-1 text-[15px] leading-snug text-fg md:pb-0 md:text-[17px] md:leading-relaxed">
      Some US stocks now trade on Solana 24/7, so you can buy or sell them even when Wall Street is shut. Lightout checks
      if selling on Sunday costs you.
    </p>
  );
}

const STOCKS = ASSETS.filter((a) => a.type === "stock");
/** A quote counts as live for 10 minutes: the slowest refresh the site already shows as current (Demo-mode prices). */
const QUOTE_MAX_AGE = 10 * 60_000;

/** The token pages' cached sell quotes, read at request time; never a new Jupiter call. Never rejects. */
async function sellCosts(): Promise<SellCosts> {
  await connection();
  return recentSellCosts(STOCKS, QUOTE_MAX_AGE).catch(() => ({}));
}

export default function Home() {
  return (
    <>
      <Suspense fallback={<TickerSkeleton />}>
        <TickerLive />
      </Suspense>
      <Intro />
      <Suspense fallback={<HeroSkeleton />}>
        <HeroLive />
      </Suspense>
      <FindingCard />
      <SundayCheck stocks={STOCKS.map((a) => a.symbol)} seller={SELLER} costs={sellCosts()} />
      <Suspense fallback={<ListSkeleton />}>
        <AssetListLive />
      </Suspense>
    </>
  );
}
