import type { Metadata } from "next";

export const metadata: Metadata = { title: "Method" };

export default function MethodPage() {
  return (
    <article className="pt-14">
      <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-muted">Method</p>
      <h1 className="mt-5 font-serif text-5xl leading-[1.05] sm:text-6xl">How the numbers are made.</h1>
      <p className="mt-6 max-w-xl text-muted">A plain-English account of the data, the rules and the checks behind every number on Lightout is being prepared for this page.</p>
    </article>
  );
}
