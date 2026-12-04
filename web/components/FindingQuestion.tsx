"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

// The finding as a one-tap question. Before a tap: the question and two buttons, nothing that gives the answer away.
// After a tap: a lead word, the finding sentence, the stats line and the links (passed in from FindingCard, which reads
// them from web/data). The choice lives in memory only. Focus moves to the answer, since the tapped button is gone.

type Pick = "higher" | "lower";

const focus = "focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-lilac";

export function FindingQuestion({ question, kicker, sentence, detail, children }: {
  question: string; kicker: ReactNode; sentence: string; detail: string; children: ReactNode;
}) {
  const [pick, setPick] = useState<Pick | null>(null);
  const answer = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (pick) answer.current?.focus();
  }, [pick]);

  return (
    <div aria-live="polite">
      {pick === null ? (
        <>
          <p id="finding-question" className="font-serif text-[1.35rem] leading-snug text-fg sm:text-2xl md:text-3xl">{question}</p>
          <div role="group" aria-labelledby="finding-question" className="mt-4 flex gap-3 md:mt-6">
            {(["higher", "lower"] as const).map((p) => (
              <button key={p} type="button" onClick={() => setPick(p)}
                className={`min-h-11 min-w-28 rounded-full border border-line px-6 font-mono text-sm capitalize text-fg transition-colors hover:border-lilac ${focus}`}>
                {p}
              </button>
            ))}
          </div>
        </>
      ) : (
        <div ref={answer} tabIndex={-1} className="answer-fade outline-none">
          <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-muted">{kicker}</p>
          <p className="mt-3 font-serif text-[1.45rem] leading-snug text-fg sm:text-2xl">
            {pick === "higher" ? "Right." : "Not quite."} {sentence}
          </p>
          <p className="mt-2 text-[15px] leading-relaxed text-muted">That is an average, not every time.</p>
          <p className="tabular mt-4 font-mono text-[11px] leading-relaxed text-muted">{detail}</p>
          {children}
        </div>
      )}
    </div>
  );
}
