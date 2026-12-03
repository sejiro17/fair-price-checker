import { Suspense } from "react";
import { pageMeta } from "@/lib/meta";
import { FindingCard } from "@/components/FindingCard";
import { AssetListLive, HeroLive, HeroSkeleton, ListSkeleton, TickerLive, TickerSkeleton } from "@/components/Live";

export const metadata = pageMeta({
  title: "Lightout · Tokenized stocks when Wall Street is closed",
  description: "Tokenized stock prices on Solana, and what happened in past weekends while Wall Street was closed.",
  path: "/",
});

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
