import type { Metadata } from "next";
import { LampDrawing } from "@/components/Lamp";

export const metadata: Metadata = { title: "Finding" };

export default function FindingPage() {
  return (
    <article className="grid gap-12 pt-14 md:grid-cols-[minmax(0,8fr)_minmax(0,4fr)]">
      <div>
        <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-muted">The weekend finding</p>
        <h1 className="mt-5 font-serif text-5xl leading-[1.05] sm:text-6xl">What happens while the lights are out.</h1>
        <p className="mt-6 max-w-xl text-muted">The full write-up of the weekend finding, with its ranges, sample sizes and limits, is being prepared for this page.</p>
      </div>
      <LampDrawing className="hidden w-32 justify-self-end opacity-60 md:block" />
    </article>
  );
}
