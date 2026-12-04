import { Suspense } from "react";
import { pageMeta } from "@/lib/meta";
import { FindingCard } from "@/components/FindingCard";
import { AssetListLive, HeroLive, HeroSkeleton, ListSkeleton, TickerLive, TickerSkeleton } from "@/components/Live";
import { SundayCheck } from "@/components/SundayCheck";
import { ASSETS, SELLER } from "@/lib/content";

export const metadata = pageMeta({
  title: "Lightout · Tokenized stocks when Wall Street is closed",
  description: "Some US stocks now trade on Solana even when Wall Street is shut, and Lightout checks if selling on Sunday costs you.",
  path: "/",
});

/** Plain-language intro for first-time visitors: static copy, part of the page shell (no live data). */
function Intro() {
  return (
    <p className="max-w-2xl pb-1 text-[15px] leading-snug text-fg md:pb-0 md:text-[17px] md:leading-relaxed">
      US stocks like Nvidia and Tesla now trade on Solana 24/7, so you can buy or sell them even when Wall Street is shut.
      Lightout checks if selling on Sunday costs you.
    </p>
  );
}

const STOCKS = ASSETS.filter((a) => a.type === "stock");

export default function Home() {
  return (
    <>
      <Suspense fallback={<TickerSkeleton />}>
        <TickerLive />
      </Suspense>
      <Intro />
      {/* the finding question comes before the lamp hero, so it is on the first screen of a phone */}
      <FindingCard />
      <div className="mt-12 md:mt-6">
        <Suspense fallback={<HeroSkeleton />}>
          <HeroLive />
        </Suspense>
      </div>
      <div className="mt-10 md:mt-14">
        <SundayCheck stocks={STOCKS.map((a) => a.symbol)} seller={SELLER} />
      </div>
      <Suspense fallback={<ListSkeleton />}>
        <AssetListLive />
      </Suspense>
    </>
  );
}
