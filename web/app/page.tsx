import { Suspense } from "react";
import { HomeLive, HomeSkeleton } from "@/components/Live";

export default function Home() {
  return (
    <Suspense fallback={<HomeSkeleton />}>
      <HomeLive />
    </Suspense>
  );
}
