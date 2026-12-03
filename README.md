# Lightout

Lightout shows what happens to tokenized stock prices on Solana when Wall Street is closed.

**Live site:** https://lightoutapp.vercel.app

## Screenshots

| Homepage (phone) | NVDAx stock page (phone) |
|---|---|
| <img src="docs/screenshots/home-390.png" alt="Lightout homepage on a phone: the street lamp, market status, clocks and the live ticker" width="320"> | <img src="docs/screenshots/nvdax-390.png" alt="NVDAx stock page on a phone: live price, change since the last close and the cost to trade" width="320"> |

<img src="docs/screenshots/finding-scatter-desktop.png" alt="Weekend move against Monday, one dot per stock-weekend, with the pre-registered fitted line" width="800">

## The finding

Across 14 tokenized stocks (Jul 2025 to Nov 2026), after a weekend drop of 1% or more, Sunday sellers got on average about 1.2% less than the price 30 minutes after Monday's open.

The average shortfall for a seller at Sunday 20:00 UTC, as % of the Friday close, was **1.15%** (95% interval 0.49% to 1.76%), from 92 stock-weekends from 29 weekends.

- **Fade:** Weekend moves in tokenized stocks typically fade by about half by early Monday: 0.48 (0.16 to 0.78), 484 stock-weekends from 72 weekends.
- **Weeknights:** On weeknights, moves held; on weekends, they faded: 1.03 (0.85 to 1.18) on weeknights, 1,528 stock-nights from 264 nights.
- **Rallies:** Weekend rallies pointed the same way, with buyers paying more, but the evidence was not clear enough to claim: 1.00% (−0.05% to 1.92%), 177 stock-weekends from 59 weekends.

These are historical averages, not advice. Charts: [/finding](https://lightoutapp.vercel.app/finding). How the numbers are made: [/method](https://lightoutapp.vercel.app/method).

## What the site does

- **Live market status.** A street lamp that is lit while the US market is open, dimmed on weeknights and off at weekends and on holidays, with the visitor's local time, New York time and a countdown to the next open or close.
- **Live prices since the official close.** Every token's current price and its change since the last official close, in a list and a scrolling ticker.
- **Research context.** Each market status comes with a line backed by the research. At weekends, stock cards show the weekend result for moves of 1% or more, with its range and sample size. There is no such line for the ETFs.
- **Live cost to trade.** On each stock page, Jupiter's price impact for buying and selling $100 and $1,000 of the token, with each quote against Jupiter's current price as a secondary line.
- **Solana pools.** The token's top Solana pools against USDC, USDT or SOL, by liquidity.
- **Research pages.** [/finding](https://lightoutapp.vercel.app/finding) shows the results as charts, [/method](https://lightoutapp.vercel.app/method) explains the data, rules and checks, and each stock page lists its own past weekends.

If a live source is slow or down, the site shows the last good data with a "delayed" note, or a calm "unavailable right now" message if there is none.

## How the CoinGecko API is used

All calls use the CoinGecko **Pro API** (`pro-api.coingecko.com/api/v3`, key in the `x-cg-pro-api-key` header). The **on-chain** endpoints (`/onchain/...`) serve GeckoTerminal's DEX data through the same API. The key is read from an environment variable, and on the website it is used on the server only.

### Research (`scripts/`, `tests/`)

| Endpoint | What it powers |
|---|---|
| `/ping` | Checks that the key works (`tests/day1_data_check.py`). |
| `/coins/categories/list` | Finds the tokenized-stock categories (day-1 check). |
| `/coins/markets` | Lists the `xstocks-ecosystem` tokens by volume, to choose the tokens (`select_stocks.py`). Also used in the feasibility check and the close snapshot. |
| `/coins/list` (with platforms) | Each token's Solana mint address. |
| `/coins/{id}` | First look at one token's detail, Solana address and price (day-1 check). |
| `/coins/{id}/market_chart` | First look at how much history exists (day-1 check). |
| `/coins/{id}/market_chart/range` | The hourly token prices behind every research result (`pull_history.py`). |
| `/rwas/list`, `/rwas/markets`, `/rwas/{id}` | The RWA endpoints, checked on day 1. `/rwas/list` labels each asset as a stock or an ETF; `/rwas/{id}` also lists every tokenized version of a stock for the feasibility check. |
| `/rwas/{id}/tickers` | The markets for every tokenized version of a stock (feasibility check). |
| `/derivatives`, `/derivatives/underlyings` | The Tesla derivatives index around the close, checked as a benchmark (day-1 check, `snapshot_close.py`). |
| `/onchain/networks/solana/tokens/{address}/pools` | The biggest Solana pool for each token (selection, feasibility check, close snapshot). |
| `/onchain/networks/solana/pools/{pool}/ohlcv/hour` | Hourly pool candles behind the weekend pool-volume check (`pull_history.py`, `volume_check.py`). |
| `/onchain/networks/solana/pools/{pool}/ohlcv/day` | First look at pool candles (day-1 check). |
| `/onchain/networks/solana/tokens/multi/{addresses}` | Token data across pools for the "cheapest place to buy" feasibility check (`feasibility_cheapest.py`). The feature was dropped. |

### Live site (`web/`)

| Endpoint | What it powers |
|---|---|
| `/simple/price` | The current price of every token, in one call. |
| `/coins/{id}/market_chart/range` | The token's hourly price at the last official close hour: the starting point for every "% since close". |
| `/coins/{id}/market_chart/range` (last weekend) | Each stock's hourly prices around the most recent completed weekend, for "Last weekend: how it played out" on [/finding](https://lightoutapp.vercel.app/finding): one call per stock per weekend, measured with the research's own rules and shown as context, not part of the research. |
| `/onchain/networks/solana/tokens/{mint}/pools` | The top Solana pools on each stock page. |

The site credits its sources where the data appears: "Data provided by CoinGecko", linking to coingecko.com, and "On-chain data provided by GeckoTerminal".

## How Solana is used

- **Token mint addresses.** Every token is the xStocks token on Solana. Its mint address, from CoinGecko's platform list, is shown on its stock page with a copy button.
- **Solana pool data.** The top pools for each token, from CoinGecko's on-chain endpoints.
- **Live Jupiter quotes.** For $100 and $1,000, a quote to buy the token with USDC and a quote to sell the same dollar amount back to USDC, from Jupiter's public quote API. The cost shown is Jupiter's price impact; each quote against Jupiter's current price is a secondary line, which includes DEX fees but not Solana network fees.
- **Links.** "Trade on Jupiter" opens a Jupiter swap from USDC into the token, and "View on Solana Explorer" opens the mint address.
- **Weekend pool-volume research.** Weekend pool volume is clearly lower than weekday volume for all 5 xStocks tokens checked (median weekend volume 23% to 36% of weekday; [liquidity_check.md](liquidity_check.md)). Volume is not trading cost.

## Method in brief

- **Written down first.** The measures that decide what the site says were written into [analysis_plan.md](analysis_plan.md) and committed before they were run, and the git history shows the order. The weekend measures were written after an earlier version of the analysis had been seen, and the plan records what was known at that point. The weeknight extension and the stale-price check were committed before any of their numbers were computed.
- **Discovery and test.** Weekends before 1 Aug 2026 are the discovery set, and weekends from 1 Aug 2026 are the test set. The later period is below our own minimum sample size, so it is a weak check.
- **Cleaning.** Single-hour price spikes are treated as data errors. The first 14 days after each token's launch, and after any data gap longer than 7 days, are excluded. PFEx was excluded because of gaps in its data.
- **Uncertainty.** The 95% intervals come from a bootstrap that resamples whole weekends (whole calendar weeks for the weeknight comparison), so tokens moving together on the same weekend are not counted as independent evidence.
- **Validation.** We compared the token price at the official close hour with Nasdaq's official close for TSLA, NVDA, AAPL, MSTR and SPY over 1,746 asset-days. The median gap was 0.13% and the 95th percentile was 0.54%, both inside the pass rule set before the check (under 0.25% and under 1.0%). The official prices were used only for this check and are not in this repository.
- **Data checks and sensitivity.** Unusually large moves were checked against independent sources ([data_check_nov2026.md](data_check_nov2026.md)), and the results were re-run without doubtful cases and under a stale-price rule written before it was run ([results/sensitivity_stale.md](results/sensitivity_stale.md)). The published results were kept as pre-registered. The NVDAx weekend of 21 Nov 2026 is an extreme but real move and stays in the data.
- **Data in this repository.** Committed result files contain percentages derived from CoinGecko API prices, not raw prices.

Full results: [findings_summary.md](findings_summary.md). In plain words, on the site: [/method](https://lightoutapp.vercel.app/method).

## Built during the hackathon

Every commit in this repository is dated between 1 and 3 Dec 2026. None is dated before 1 Dec 2026; the first is "Day 1: project setup and data access check", on 1 Dec 2026. On the evening of 1 Dec the history was rewritten once to change the commit email, which changed the commit hashes; the next commit, "Update plan commit references after email rewrite", updated the two hashes quoted in the results files. Author and commit dates match on every commit.

- **1 Dec 2026:** project setup and CoinGecko data check; price history download; spike and burn-in cleaning rules; the analysis plan; weekend analysis v1, v2 and v2.1; findings frozen.
- **2 Dec 2026:** validation against official closes; the "cheapest place to buy" feasibility check (dropped); the weeknight plan and analysis; the liquidity checks and app wording rules; the website: homepage, market status, stock pages with Solana pools and Jupiter costs, and the Finding and Method pages with charts.
- **3 Dec 2026:** the lilac design and motion; the data check of every unusually large move; the stale-price rule and sensitivity check; the Data checks section on the Method page; retries and last-good fallback for live data.

## How Lightout differs from the Builder Kit recipe

The Long Tail Builder Kit's [Tokenized stocks on Solana](https://faint-thicket-5vqq.here.now/recipes/rwa-analytics/) recipe has a section, "Price moves while the US market is closed", that shows hourly prices from `/coins/{id}/market_chart` split by NYSE session. Lightout works on the same question from a different angle:

- **The recipe shows price moves by session. Lightout tests whether weekend moves still held 30 minutes after Monday's open,** using a plan committed before the results, a discovery/test split, validation against official closes, and checks of unusual data points.
- **It measures what that meant for Sunday sellers** (the headline above), and contrasts weekends with weeknights.
- **It puts live context next to the finding:** the market's open or closed status, and the live cost to trade each token on Solana, estimated by Jupiter.

## Run it yourself

```bash
git clone https://github.com/sejiro17/lightout.git
cd lightout
```

**API keys.** Copy `.env.example` to `.env` (for the Python scripts) and to `web/.env.local` (for the website), then add your own `COINGECKO_API_KEY` (a CoinGecko plan with Pro API access) and, optionally, `JUPITER_API_KEY` (without it, Jupiter's keyless limit applies) and `COINGECKO_DEMO_API_KEY` (a free CoinGecko Demo key: the website switches to it if the Pro API rejects `COINGECKO_API_KEY`, and then keeps to a fixed call budget of at most 298 calls a day, with prices refreshing every 10 minutes). Never commit these files; they are ignored by git.

**Jupiter budget.** The homepage's Sunday check reuses a token's Jupiter quotes for up to 10 minutes and otherwise refreshes them through the stock pages' quote function (one price call and four quotes, each retried once if it fails), up to 300 Jupiter calls a New York day, retries included; beyond that, or on any failure, it shows "Live cost unavailable right now".

### The Python analysis

Python 3.12:

```bash
python3.12 -m venv .venv
.venv/bin/pip install -r requirements.txt
```

The frozen results are committed in `results/`, so some checks run from them without any API calls or raw data, for example:

```bash
.venv/bin/python scripts/data_check_nov2026.py
```

The website's data is committed too (`web/data/`), so the site runs without the analysis. Rebuilding that data with `scripts/export_site_data.py` also needs the token list saved by `scripts/select_stocks.py`, so it is part of the full rerun.

To rerun everything from the start (the raw data is not in the repository), run these in order:

1. `tests/day1_data_check.py`: checks the API and saves the asset list.
2. `scripts/select_stocks.py`: chooses the tokens.
3. `scripts/pull_history.py`: downloads the hourly history.
4. `scripts/build_clean.py`: cleans it.
5. `scripts/weekend_analysis.py`, `scripts/weekend_analysis_v2.py`, `scripts/weekend_analysis_v2_1.py`: the weekend analysis. The full panels, with prices, are written to `data/panels/` (not committed); `results/` gets copies with percentages only.
6. `scripts/weeknight_analysis.py`: the weeknight analysis.
7. `scripts/freeze_checks.py`, `scripts/fitted_line.py`, `scripts/sensitivity_stale.py`, `scripts/data_check_nov2026.py`: checks and sensitivity.
8. `scripts/export_site_data.py`: the website's data.

Run each with `.venv/bin/python` from the project folder. A fresh run chooses tokens by current volume and downloads data up to the time of the run, so its numbers will not match the frozen results exactly. The validation step is not reproducible from this repository, because it needs official daily prices that are not included.

### The website

Node.js 20.9 or newer:

```bash
cd web
npm install
npm run dev
```

Open http://localhost:3000. After rerunning `scripts/export_site_data.py`, restart `npm run dev`: the dev server does not reload changed data files. More notes for developers: [web/README.md](web/README.md).

## Limits

- These are token prices, not stock-market prices: CoinGecko's price for the token, combined across all blockchains.
- The results cover one period, July 2025 to November 2026, in which markets mostly rose. They rest on small samples and were measured from Sunday 20:00 UTC only.
- Fees, spreads and the price impact of the trade itself are not included. This is not investment advice.

More on the limits: [/method](https://lightoutapp.vercel.app/method).
