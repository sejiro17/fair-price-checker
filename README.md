# Lightout

Lightout shows what happens to tokenized US stocks on Solana while Wall Street is closed. I built it to answer one question: when a stock token drops over the weekend, does selling on Sunday cost you?

**The finding.** Across 14 tokenized stocks (Jul 2025 to Nov 2026), after a weekend drop of 1% or more, Sunday sellers got on average about 1.2% less than the price 30 minutes after Monday's open: **1.15%** of the Friday close (95% interval 0.49% to 1.76%), from 92 stock-weekends from 29 weekends.

Built for the Long Tail hackathon (CoinGecko API x Superteam).

<img src="docs/screenshots/finding-scatter-desktop.png" alt="Weekend move against Monday, one dot per stock-weekend, with the pre-registered fitted line" width="800">

Live site: https://lightoutapp.vercel.app

## How I measured it

I took CoinGecko's hourly token prices (`/coins/{id}/market_chart/range`) and compared each token's price at Sunday 20:00 UTC with its Friday close and with its price 30 minutes after Monday's open. The measures are in [analysis_plan.md](analysis_plan.md), committed before I ran them, and the ranges resample whole weekends, so stocks that moved together don't count as separate evidence. Token prices matched Nasdaq's official closes closely (median gap 0.13% over 1,746 asset-days, for five assets); the full results are in [findings_summary.md](findings_summary.md).

## What the site shows

The homepage shows whether Wall Street is open, each token's move since the last official close, and a Sunday check that turns the finding into dollars. Stock pages add their top Solana pools, Jupiter's price impact before fees and each stock's past weekends; [/finding](https://lightoutapp.vercel.app/finding) has the charts and [/method](https://lightoutapp.vercel.app/method) the rules. Each stock page also shows the token's Solana mint address, with links to Solana Explorer and to trade it on Jupiter.

## Run it

```bash
git clone https://github.com/sejiro17/lightout.git
cd lightout
cp .env.example .env            # for the Python scripts
cp .env.example web/.env.local  # for the website
cd web && npm install && npm run dev   # http://localhost:3000
```

Add a `COINGECKO_API_KEY` with Pro API access; the Jupiter and Demo keys are optional. If the Pro API rejects the key, the site switches to the Demo key and keeps to at most 298 calls a day, refreshing prices every 10 minutes. The Sunday check reuses Jupiter quotes for up to 10 minutes and stops at 300 Jupiter calls a New York day, retries included. Developer notes: [web/README.md](web/README.md).

The analysis needs Python 3.12 (`requirements.txt`). `scripts/data_check_nov2026.py` checks the frozen results in `results/` without API calls. A full rerun runs `tests/day1_data_check.py`, `select_stocks.py`, `pull_history.py`, `build_clean.py`, the analyses and checks, then `export_site_data.py`; it picks tokens by current volume, so it won't match the frozen numbers exactly.

## Limits

These are CoinGecko token prices, combined across chains, not stock-market prices. They cover one period, July 2025 to November 2026, in which markets mostly rose; they rest on small samples, were measured from Sunday 20:00 UTC only, and leave out fees, spreads and the price impact of the trade itself. None of this is investment advice.

## Compared with the Builder Kit

The Long Tail Builder Kit's [Tokenized stocks on Solana](https://faint-thicket-5vqq.here.now/recipes/rwa-analytics/) recipe shows hourly price moves by NYSE session. Lightout tests one question about that gap with a plan committed first: did weekend moves still hold 30 minutes after Monday's open, and what did that mean for Sunday sellers?

## Data

Prices from [CoinGecko](https://www.coingecko.com) and on-chain Solana pool data from [GeckoTerminal](https://www.geckoterminal.com), both through the CoinGecko API. Trading quotes from Jupiter's public API.

Which CoinGecko and GeckoTerminal endpoints it uses, with call budgets: [docs/coingecko-usage.md](docs/coingecko-usage.md)
