# Day 1 findings: CoinGecko data access check

*Price source: all prices in this file are from the CoinGecko API (token, derivatives and on-chain Solana pool endpoints), from a single snapshot.*

**Project:** live fair price checker for tokenized US stocks on Solana.

**Source:** only the saved responses in `data/raw/` (kept on the local machine, not in git). 13 API calls, one run, started Tuesday 1 Dec 2026, 19:23 Lagos (18:23 UTC, 13:23 New York). All prices are in USD and are a single snapshot.

## Test results

"Worked" means the call returned status 200 with data.

| Test | Endpoint | Worked | Notes |
|---|---|---|---|
| a | `/ping` | Yes | API replied. |
| b | `/coins/categories/list` | Yes | 858 categories, including `xstocks-ecosystem` and `tokenized-stock`. |
| c | `/coins/markets` (category `xstocks-ecosystem`) | Yes | 132 tokens, all with a price. 111 had 24h volume above 0. |
| d | `/coins/tesla-xstock` | Yes | Tesla xStock (TSLAx), price 422.09. Solana address included. |
| d | `/onchain/networks/solana/tokens/{address}/pools` | Yes | 20 pools with price, liquidity and 24h volume. |
| e | `/rwas/list` | Yes | 1,909 assets: 1,581 stocks, 316 ETFs, 12 commodities. No price fields. |
| e | `/rwas/markets` (`asset_type=stock`) | Yes | 250 stocks. Market data is for the tokenized versions. |
| e | `/rwas/tesla` | Yes | 12 Tesla tokens, 3 of them listed on Solana. |
| f | `/coins/tesla-xstock/market_chart` (daily) | Yes | 91 points, 3 Sep to 1 Dec 2026. |
| f | `/coins/tesla-xstock/market_chart` (hourly) | Yes | 2,161 points, 2 Sep to 1 Dec 2026, no gaps. |
| f | `/onchain/networks/solana/pools/{pool}/ohlcv/day` | Yes | 90 daily candles, 3 Sep to 1 Dec 2026, no missing days. |
| g | `/derivatives/underlyings` (`underlying_type=rwa`) | Yes | 250 assets. Tesla `current_price` 422.27. |
| h | `/derivatives` (`rwa_ids=tesla`) | Yes | 72 Tesla perpetual contracts, each with `price` and `index`. |

## Q1. Does the plan give us tokenized-stock prices, liquidity and price history on Solana?

**Yes for TSLAx, the one token tested on Solana, with limits.**

| Need | Available | Field | File | Limit |
|---|---|---|---|---|
| Price on Solana | Yes | `base_token_price_usd` / `quote_token_price_usd` (per pool) | `d_solana_pools.json` | Differs from pool to pool. |
| Overall token price | Yes | `market_data.current_price.usd` | `d_coin_detail.json` | One price for the token, which is listed on several chains. Not Solana only. |
| Liquidity on Solana | Yes, current only | `reserve_in_usd` (per pool) | `d_solana_pools.json` | No liquidity history in any saved file. |
| 24h volume on Solana | Yes | `volume_usd.h24` (per pool) | `d_solana_pools.json` | First 20 pools only. |
| Price history, overall token | Yes, daily and hourly | `prices`, `total_volumes` | `f_history_daily.json`, `f_history_hourly.json` | Not Solana only (no chain filter in the request). |
| Price history on Solana | Yes, daily | `ohlcv_list` (open, high, low, close, volume) | `f_pool_ohlcv_daily.json` | One pool (the most liquid TSLAx / USDC pool). |

What the 20 pools show:

- Total liquidity is about $3.27M and 24h volume about $3.20M.
- The largest pool (TSLAx / USDC on `raydium-clmm`) holds about $2.38M, 73% of that liquidity. Its price was 420.77.
- 8 pools price TSLAx against USDC or SOL. They hold about $3.11M (95%), with prices from 420.77 to 425.33.
- The other 12 pair TSLAx with other tokens. They hold about $0.16M (5%), with TSLAx prices from 411.83 to 423.57.
- So the checker needs a rule for which pools count. Taking any pool could show a misleading price.

## Q2. Does CoinGecko give us the real underlying stock's price (e.g. Tesla on NASDAQ)?

**No. None of the saved responses has a field identified as the NASDAQ price, or any stock exchange price.**

### The `e_rwas_` files

- `e_rwas_list.json` fields: `id`, `symbol`, `name`, `asset_type`. No price.
- `e_rwas_markets_stocks.json` fields: `id`, `symbol`, `name`, `asset_type`, `image`, and `tokenized_market_data` containing `current_price`, `market_cap`, `total_volume`, `high_24h`, `low_24h`, `price_change_24h`, `price_change_percentage_24h`, `market_cap_change_24h`, `market_cap_change_percentage_24h`, `last_updated`.
- `e_rwas_detail.json` fields: `id`, `symbol`, `name`, `asset_type`, `image`, `web_slug`, `last_updated`, `tokens` (`id`, `symbol`, `name`, `platforms`, `issuer_details`), and `tokenized_market_data` with the fields above plus `price_change_percentage_1h_in_currency`, `..._24h_in_currency`, `..._7d_in_currency`, `..._14d_in_currency`, `..._30d_in_currency`, `..._200d_in_currency`, `..._1y_in_currency`.

Every price in these files sits under `tokenized_market_data`. It describes the tokens, not the share traded on NASDAQ.

### The `g_` and `h_` derivatives files

- `g_derivatives_underlyings.json` fields: `id`, `symbol`, `name`, `underlying_type`, `current_price`, `price_change_percentage_24h`, `open_interest`, `open_interest_change_percentage_1h`, `open_interest_change_percentage_24h`, `funding_rate`, `total_volume`.
  - Tesla `current_price` is 422.27. The response does not say where this price comes from or how it is calculated, and has no timestamp.
- `h_derivatives_tickers.json` fields: `market`, `symbol`, `index_id`, `coin_id`, `rwa_id`, `exchange_id`, `price`, `price_percentage_change_24h`, `contract_type`, `index`, `basis`, `spread`, `funding_rate`, `open_interest`, `volume_24h`, `last_traded_at`, `expired_at`.
  - `price` is the price of the perpetual contract on that market. `index` is the reference price listed for that contract.
  - `exchange_id` refers to derivatives venues (for example `binance_futures`), not stock exchanges.
  - `index` is not one single number: across 72 contracts it ranges from 421.76 to 423.22 (0.35% apart), median 422.62.
  - `index_id` is `TSLA` for 64 contracts. The other 8 use different labels, including `TSLAX` on 3 (Kraken, XT.COM, HTX), which may mean they follow the token and not the share.
  - The response does not say where any `index` value comes from.

A search of the saved responses for field names such as NASDAQ, NYSE, stock price, underlying price, spot price, reference price, market hours and previous close found none. "Nasdaq" appears only inside product names (for example "Nasdaq xStock").

### The nearest numbers, side by side (Tesla)

| Number | Value | What it is |
|---|---|---|
| Largest Solana pool | 420.77 | TSLAx price in one pool |
| `/coins/tesla-xstock` | 422.09 | TSLAx token price |
| `tokenized_market_data.current_price` | 422.21 | Price across tokenized Tesla |
| `/derivatives/underlyings` `current_price` | 422.27 | Source not stated |
| Median of 72 `index` values | 422.62 | Derivatives reference prices |
| NASDAQ price | Not in the data | |

The largest pool is 0.36% below the underlyings price and 0.44% below the median index. The values were not all captured at the same second, so treat these gaps as rough.

`current_price` (file `g_`) and `index` (file `h_`) could serve as a stand-in for the stock price. If used, they should be labelled as an estimate from derivatives markets, not as the NASDAQ price.

## Data limits

**How far back (hourly history check, 4 calls, 1 Dec 2026; files `data/raw/i_*.json`)**

Per CoinGecko's docs, hourly token prices come in windows of up to 100 days per call (`/market_chart/range`). Pool candles go back to Sep 2021 on the Analyst plan, at most 6 months and 1,000 candles per call. In practice, TSLAx's own start date is the limit:

| Data | Hourly history starts | Notes |
|---|---|---|
| Token price (all chains) | 29 Jun 2025, 12:00 UTC | One 21-hour gap on the first day, then no gaps. About 17 months to date, so about 6 calls of 100 days for the full history. |
| Token price, single request over 100 days | Not possible | `/market_chart` with `days=365` and `interval=hourly` returned an error (`days_limit exceeded permissable value`) rather than switching to daily. |
| Oldest TSLAx / USDC pool (created 27 Jun 2025) | 29 Jun 2025, 10:00 UTC | Hours with no trades are left out: 51 hours missing over the first month, as trading was thin early. |
| Biggest pool (created 11 Feb 2026) | 11 Feb 2026, 11:00 UTC | Starts at creation. 4 single missing hours in the first month. |

- The hourly history from 1 Dec covered 90 days, which includes 13 weekends. Going back to June 2025 gives about 74 weekends.
- The biggest pool only exists from Feb 2026. Pool history before then must come from older, smaller pools.

**Hourly vs daily**
- Token price: daily and hourly both work. 5-minute data was not tested.
- Solana pool candles: daily and hourly both work.
- The last point in each history series is for the current, unfinished period.

**Coverage**
- Solana address, pools and history were checked for TSLAx only. The other 131 tokens in the xStocks category were not checked on Solana.
- Of the 12 Tesla tokens, those from xStocks, Ondo Finance and Backpack Securities list Solana. Only the xStocks one was tested.
- Thin trading: of 132 tokens, 68 had 24h volume of $10,000 or more. This volume is not Solana only.
- Old prices: 21 of 132 had not updated for more than 24 hours (the oldest about 160 days).
- The pools, `/rwas/markets` and underlyings responses each came back as a full page (20, 250 and 250 rows), so there may be more. Pool totals above cover those 20 only.
- 4 of the 250 underlyings had no `current_price`.

**Missing or unconfirmed**
- No real stock exchange price.
- No liquidity history.
- No history for any stand-in reference price (none was requested).
- Behaviour outside US market hours: the snapshot was taken on a Tuesday at 13:23 New York time, during regular trading. Nights, weekends and holidays are untested, and the gaps above may look different then.
- `basis` in `h_derivatives_tickers.json` matches the simple percentage gap between `price` and `index` in only 3 of 72 rows. Check its definition before using it.
- Call limits and rate limits of the plan were not checked, and the saved responses do not name the plan.

## Decisions

**1. Benchmark (decided 1 Dec 2026)**
- In the live app, the reference price is the token's own hourly price at the official NASDAQ close: 20:00 UTC during US daylight saving time, 21:00 UTC otherwise, and earlier on half-days (for example 18:00 UTC on 27 Nov 2026).
- Official NASDAQ closes are used only to check this reference privately for a sample of dates. They are never shown in the app.
- The derivatives index is not trusted yet. `scripts/snapshot_close.py` records the token price, the biggest Solana pool price and the derivatives index at the close so they can be compared.

**2. What the app tells users (product decision, 1 Dec 2026)**
- The app never says "overpriced" or "underpriced".
- It shows three facts:
  1. How far the token is above or below Friday's close, in %.
  2. How often past weekend moves of that size held until Monday's open.
  3. The price impact of buying a set dollar amount.
- Reason: a weekend gap can reflect real news while NASDAQ is shut, so it is not proof of a wrong price.
