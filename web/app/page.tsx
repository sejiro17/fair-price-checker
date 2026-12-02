import { Suspense } from "react";
import { FindingCard } from "@/components/FindingCard";
import { AssetListLive, HeroLive, HeroSkeleton, ListSkeleton, TickerLive, TickerSkeleton } from "@/components/Live";

export default function Home() {
  return (
    <>
      <Suspense fallback={<TickerSkeleton />}>
        <TickerLive />
      </Suspense>
      <Suspense fallback={<HeroSkeleton />}>
        <HeroLive />
      </Suspense>
      <FindingCard />
      <Suspense fallback={<ListSkeleton />}>
        <AssetListLive />
      </Suspense>
    </>
  );
}
