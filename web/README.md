# Lightout

The website for the weekend-price analysis in this repository. Next.js (App Router, TypeScript, Tailwind).

## Run locally

1. Create `web/.env.local` with one line: `COINGECKO_API_KEY=` followed by your CoinGecko Pro API key.
   The key is read only on the server (`lib/coingecko.ts`, guarded by `server-only`) and never reaches the browser.
   `.env*` files are gitignored.
2. `npm install`, then `npm run dev` and open http://localhost:3000.

Without a key the site still works and shows a calm "Live data temporarily unavailable" state.

## Where the words and numbers come from

- `findings_summary.md` (repo root) is the source of truth. `scripts/export_site_data.py` exports the summary
  numbers, with ranges and sample sizes, to `web/data/*.json`, and checks that every sentence it exports appears
  word for word in `findings_summary.md`. Rerun it after any change to the findings. It never reads `data/validation/`.
  After rerunning it, restart `npm run dev`: the dev server does not reload changed JSON files.
  If a change to `app/globals.css` does not show up even after a restart, stop the dev server, delete `.next/dev`
  (Turbopack's dev cache, rebuilt automatically) and start it again.
- Status headlines (`lib/content.ts`) are claim-free on purpose; any claim lives in the context lines, which come from
  `findings_summary.md`.

## Live data

- Current prices: one CoinGecko call for all 16 tokens, cached on the server for 60 seconds.
- Last official close: the token's hourly price stamped exactly on the last official close hour (rule F in
  `analysis_plan.md`), cached until the next close; a missing point means a missing close, with no fallback.
- Market calendar (`lib/market.ts`): NYSE holidays and early closes for 2026 and 2027.
- Slow or failed sources (`lib/livefetch.ts`): every CoinGecko and Jupiter request is tried once (3 s timeout) and
  retried once (4 s), so a hanging source falls back within about 7 seconds. Each success is saved as the "last
  good" snapshot in Vercel's Runtime Cache (`@vercel/functions` `getCache`, shared by all instances in a region,
  kept 24 hours) and in the instance's memory. If the Runtime Cache is not provided or fails, the memory copy is
  used; the app never depends on it working. If both tries fail, the page shows that snapshot with "Prices delayed · last updated HH:MM" (the time is
  rendered in the visitor's browser); only with no snapshot at all does it show "unavailable right now". Expected
  network failures are logged with `console.warn`; anything else stays `console.error`.
