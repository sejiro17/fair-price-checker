"use client";

import { useState } from "react";

/** Copies text to the clipboard and confirms briefly. */
export function CopyButton({ text, label = "Copy" }: { text: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setCopied(true);
          setTimeout(() => setCopied(false), 1800);
        } catch {
          setCopied(false);
        }
      }}
      className="rounded-full border border-line px-3 py-1 font-mono text-[11px] text-muted transition-colors hover:border-[#2e2e2e] hover:text-fg focus-visible:outline focus-visible:outline-1 focus-visible:outline-lilac"
      aria-live="polite"
    >
      {copied ? "Copied" : label}
    </button>
  );
}
