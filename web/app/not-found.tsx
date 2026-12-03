import type { Metadata } from "next";
import Link from "next/link";
import { LampDrawing } from "@/components/Lamp";

// Unknown addresses and unknown tokens (notFound() on a stock page) land here: the lamp, switched off.

export const metadata: Metadata = {
  title: { absolute: "Not found · Lightout" },
  description: "Nothing here. The lights are out.",
};

export default function NotFound() {
  return (
    <section data-status="off" className="flex flex-col items-center py-10 text-center md:py-16">
      <LampDrawing className="h-56 w-auto opacity-70 md:h-72" />
      <p className="mt-8 font-mono text-[11px] uppercase tracking-[0.18em] text-muted">404</p>
      <h1 className="mt-3 text-balance font-serif text-4xl leading-tight sm:text-5xl">Nothing here. The lights are out.</h1>
      <Link
        href="/#tokens"
        className="mt-8 font-mono text-xs text-fg underline decoration-line underline-offset-4 transition-colors hover:decoration-lilac"
      >
        &larr; Back to all tokens
      </Link>
    </section>
  );
}
