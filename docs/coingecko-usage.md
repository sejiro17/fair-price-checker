# CoinGecko and GeckoTerminal usage

Which endpoints Lightout calls, what each one powers, and the call budgets. The research results are in [findings_summary.md](../findings_summary.md).

All CoinGecko calls use the Pro API (`https://pro-api.coingecko.com/api/v3`, key in the `x-cg-pro-api-key` header). The on-chain endpoints (`/onchain/...`) serve GeckoTerminal's DEX data through the same API. Keys come from environment variables; on the website they are used on the server only.

## Research (`scripts/`, `tests/`)

| Endpoint | What it powers | Called by |
|---|---|---|
| `/ping` | Checks that the key works. | `tests/day1_data_check.py` |
| `/coins/categories/list` | Finds the tokenized-stock categories. | `tests/day1_data_check.py` |
| `/coins/markets` | Lists the `xstocks-ecosystem` tokens by volume, to choose the tokens. Also the feasibility check and the close snapshot. | `select_stocks.py`, `feasibility_cheapest.py`, `snapshot_close.py`, `tests/day1_data_check.py` |
| `/coins/list` (`include_platform=true`) | Each token's Solana mint address. | `select_stocks.py`, `feasibility_cheapest.py` |
| `/coins/{id}` | First look at one token's detail, Solana address and price. | `tests/day1_data_check.py` |
| `/coins/{id}/market_chart` | First look at how much history exists. | `tests/day1_data_check.py` |
| `/coins/{id}/market_chart/range` | The hourly token prices behind every research result. | `pull_history.py` |
| `/rwas/list`, `/rwas/markets` | First look at the RWA endpoints. The saved `/rwas/list` response labels each asset as a stock or an ETF for `select_stocks.py`. | `tests/day1_data_check.py` |
| `/rwas/{id}` | One RWA's detail, including every tokenized version of a stock. | `tests/day1_data_check.py`, `feasibility_cheapest.py` |
| `/rwas/{id}/tickers` | The markets for every tokenized version of a stock. | `feasibility_cheapest.py` |
| `/derivatives`, `/derivatives/underlyings` | The Tesla derivatives index around the close, checked as a benchmark. | `tests/day1_data_check.py`, `snapshot_close.py` |
| `/onchain/networks/solana/tokens/{address}/pools` | The biggest Solana pool for each token. | `select_stocks.py`, `feasibility_cheapest.py`, `snapshot_close.py`, `tests/day1_data_check.py` |
| `/onchain/networks/solana/pools/{pool}/ohlcv/hour` | Hourly pool candles for the weekend pool-volume check, which `volume_check.py` reads ([liquidity_check.md](../liquidity_check.md)). | `pull_history.py` |
| `/onchain/networks/solana/pools/{pool}/ohlcv/day` | First look at pool candles. | `tests/day1_data_check.py` |
| `/onchain/networks/solana/tokens/multi/{addresses}` | Token data across pools for the "cheapest place to buy" check, which was dropped. `quote_check.py` uses mints and decimals saved from it. | `feasibility_cheapest.py` |

### Research call budgets

- `select_stocks.py`, `pull_history.py` and `feasibility_cheapest.py` share one client (`scripts/cg.py`): 1.5 seconds between calls, one retry, saved responses reused, and a running total kept in `data/raw/history/_api_calls.json` that stops before 400 calls.
- `feasibility_cheapest.py`: at most 60 CoinGecko calls and 30 Jupiter calls.
- `tests/day1_data_check.py`: at most 39 calls a run. `snapshot_close.py`: at most 5.
- `quote_check.py`: at most 30 calls a run to Jupiter's keyless API (`https://lite-api.jup.ag`: `/price/v3` and `/swap/v1/quote`).

## Live site (`web/lib/coingecko.ts`)

| Endpoint | What it powers | Reused for |
|---|---|---|
| `/simple/price` | The current price of all 16 tokens, in one call. | 60 seconds |
| `/coins/{id}/market_chart/range` | The token's hourly price at the last official close hour: the starting point for every "% since close". | Until the next close; a failed call is retried after 5 minutes |
| `/coins/{id}/market_chart/range` | Each stock's hourly prices around the most recent completed weekend, for "Last weekend: how it played out" on the Finding page. One call per stock per weekend. | 3 weeks |
| `/onchain/networks/solana/tokens/{mint}/pools` | The top Solana pools on each stock page: pools against USDC, USDT or SOL, by liquidity. | 5 minutes |

Each call gets one try and one retry. If both fail, prices and pools fall back to the last good data with a "delayed" note, or an "unavailable right now" message if there is none.

### Demo fallback and its budget

If the Pro API rejects the key (401 or 403) and `COINGECKO_DEMO_API_KEY` is set, calls go to the Demo API (`https://api.coingecko.com/api/v3`, key in the `x-cg-demo-api-key` header), and Pro is tried again after an hour. In Demo mode every call passes a gate shared by all server instances, with no automatic retry:

| Calls | Rule | At most a day |
|---|---|---|
| Prices | One call for all 16 tokens, every 10 minutes | 144 |
| Pools | Per token, every 6 hours | 64 |
| Closes | Per token at the close, then at most once an hour until the close-hour point appears; 4 per token per New York day | 64 |
| Last weekend | One call per stock once Monday's point is out; asked again at most once an hour; 26 a day in all | 26 |
| Total | | 298 (about 9,200 a month) |

## Jupiter (`web/lib/jupiter.ts`)

Calls go to `https://api.jup.ag`, with `JUPITER_API_KEY` in the `x-api-key` header if it is set (otherwise Jupiter's keyless limit applies), from the server only.

| Endpoint | What it powers | Reused for |
|---|---|---|
| `/price/v3` | Jupiter's current price and decimals for all 16 mints, in one call. | 60 seconds |
| `/swap/v1/quote` | For $100 and $1,000: a quote to buy the token with USDC and a quote to sell the same dollar amount back to USDC (four quotes per token). | 60 seconds |

From each quote, the stock page shows Jupiter's own price impact under "Price impact, before fees", and the quote against Jupiter's current price as a secondary "vs Jupiter price" line, which includes DEX fees but not Solana network fees.

The homepage's Sunday check asks the server (`/api/sunday-cost`) for one stock and amount. It reuses a token's quotes for up to 10 minutes; otherwise it refreshes them through the stock pages' function: one price call and four quotes, each retried once if it fails. It makes at most 300 Jupiter calls a New York day, retries included. Past that, or on any failure, it shows "Live impact unavailable right now".

## Solana

- **Mint addresses.** Every token is the xStocks token on Solana. Its mint address, from `/coins/list` with platforms, is shown on its stock page with a copy button.
- **Pools.** The top pools for each token, from the on-chain endpoint above.
- **Jupiter.** The live quotes above.
- **Links.** "Trade on Jupiter" opens `https://jup.ag/swap?sell=<USDC mint>&buy=<token mint>`, and "View on Solana Explorer" opens `https://explorer.solana.com/address/<mint>`.

## Credits on the site

Where CoinGecko data appears, the site says "Data provided by CoinGecko" and links to coingecko.com; next to pool data it says "On-chain data provided by GeckoTerminal".
