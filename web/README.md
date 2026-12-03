# Lightout website: developer notes

The project, the finding and the full setup are described in the main [README](../README.md). This page only covers
working on the website (Next.js App Router, TypeScript, Tailwind).

## Run locally

Copy `.env.example` from the repo root to `web/.env.local` and add your own `COINGECKO_API_KEY` and, optionally,
`JUPITER_API_KEY`. Both keys are read on the server only and never reach the browser. Then run `npm install` and
`npm run dev`, and open http://localhost:3000. To open the dev site from a phone on the same network, set
`LIGHTOUT_DEV_ORIGINS` in `web/.env.local` to your computer's local IP address.

## Data and restarts

- The research numbers come from `web/data/*.json`, exported by `scripts/export_site_data.py` from the committed
  results. The export checks that every sentence it exports appears word for word in `findings_summary.md`.
- After rerunning the export, restart `npm run dev`: the dev server does not reload changed JSON files.
- If a change to `app/globals.css` does not show up even after a restart, stop the dev server, delete `.next/dev`
  (Turbopack's dev cache, rebuilt automatically) and start it again.

## Live data

- Live sources: CoinGecko (prices, the last official close, Solana pools) and Jupiter (trading costs). All calls go
  through `lib/livefetch.ts`: one try with a 3 s timeout, one retry with 4 s.
- Each success is kept as the "last good" snapshot in Vercel's Runtime Cache (`@vercel/functions`) and in the
  instance's memory. If both tries fail, the page shows that snapshot with a "delayed" note; with no snapshot at all,
  it shows "unavailable right now".
- Expected network failures are logged with `console.warn`; anything else stays `console.error`.
