# Data quality: hourly price history

*Price source: all prices in this file are from the CoinGecko API (hourly token prices, and Solana pool candles from its on-chain GeckoTerminal endpoints).*

Built 01 Dec 2026 20:32 UTC (21:32 Lagos) from the raw responses in `data/raw/history/`. Data runs up to the cutoff hour, 01 Dec 2026 19:00 UTC (rows at or after it are left out because that hour was not finished).

- Tokens: 17 (15 stocks, 2 ETFs). Stocks are the top 15 xStocks with a Solana address by 24h volume at 2026-12-01 19:08 UTC, excluding ANT, SKHY, SPCX.
- Clean files: `data/clean/token_hourly.csv` (195,794 rows), `data/clean/pool_hourly.csv` (97,217 rows). Not in git.
- API calls used in total for this download, including lookups: 247 (cap 400).
- Calls that failed twice and were skipped: 0.

## Definitions

- **Missing hours:** hours between the first and last row with no row. They are not filled.
- **Duplicates removed:** repeated hours where download windows or pages overlap. "Conflicting" counts repeats whose values differed (the first one is kept).
- **Dropped:** token points not on the hour (for example a live price), and rows at or after the cutoff.
- **Complete weekends:** weekends with a row for every hour from Friday's 16:00 New York close to the hour of Monday's 09:30 open, shown as complete / weekends inside the data's date range.

## Token price (all chains, from `/coins/{id}/market_chart/range`)

| Token | Ticker | Type | First (UTC) | Last (UTC) | Rows | Missing hours | Duplicates removed (conflicting) | Dropped | Complete weekends |
|---|---|---|---|---|---:|---:|---:|---:|---:|
| NVDAx | NVDA | stock | 2025-06-27 18:00 | 2026-12-01 18:00 | 12,498 | 31 | 5 (0) | 1 | 74 / 75 |
| TSLAx | TSLA | stock | 2025-06-29 12:00 | 2026-12-01 18:00 | 12,467 | 20 | 5 (0) | 1 | 74 / 74 |
| COINx | COIN | stock | 2025-06-30 14:00 | 2026-12-01 18:00 | 12,461 | 0 | 5 (0) | 1 | 74 / 74 |
| AAPLx | AAPL | stock | 2025-06-27 17:00 | 2026-12-01 18:00 | 12,496 | 34 | 5 (0) | 1 | 74 / 75 |
| CRCLx | CRCL | stock | 2025-06-30 18:00 | 2026-12-01 18:00 | 12,457 | 0 | 5 (0) | 1 | 74 / 74 |
| AMZNx | AMZN | stock | 2025-07-04 14:00 | 2026-12-01 18:00 | 12,365 | 0 | 5 (0) | 1 | 74 / 74 |
| MSTRx | MSTR | stock | 2025-06-30 19:00 | 2026-12-01 18:00 | 12,456 | 0 | 5 (0) | 1 | 74 / 74 |
| GOOGLx | GOOGL | stock | 2025-07-01 14:00 | 2026-12-01 18:00 | 12,437 | 0 | 5 (0) | 1 | 74 / 74 |
| HOODx | HOOD | stock | 2025-07-02 14:00 | 2026-12-01 18:00 | 12,413 | 0 | 5 (0) | 1 | 74 / 74 |
| METAx | META | stock | 2025-07-01 15:00 | 2026-12-01 18:00 | 12,436 | 0 | 5 (0) | 1 | 74 / 74 |
| PFEx | PFE | stock | 2025-11-20 07:00 | 2026-12-01 18:00 | 7,237 | 1,799 | 4 (0) | 1 | 20 / 54 |
| MCDx | MCD | stock | 2025-07-07 14:00 | 2026-12-01 18:00 | 12,293 | 0 | 5 (0) | 1 | 73 / 73 |
| AMDx | AMD | stock | 2026-01-17 09:00 | 2026-12-01 18:00 | 7,486 | 156 | 3 (0) | 1 | 41 / 45 |
| MSFTx | MSFT | stock | 2025-09-29 13:00 | 2026-12-01 18:00 | 10,243 | 35 | 4 (0) | 1 | 57 / 61 |
| GMEx | GME | stock | 2025-07-11 05:00 | 2026-12-01 18:00 | 9,193 | 3,013 | 4 (0) | 1 | 44 / 73 |
| SPYx | SPY | etf | 2025-07-01 07:00 | 2026-12-01 18:00 | 12,444 | 0 | 5 (0) | 1 | 74 / 74 |
| QQQx | QQQ | etf | 2025-07-01 15:00 | 2026-12-01 18:00 | 12,412 | 24 | 5 (0) | 1 | 74 / 74 |

## Biggest Solana pool (hourly candles, from the onchain OHLCV endpoint)

Hours with no trades have no candle, so missing hours here mostly mean no trading, not lost data. Liquidity is as of the pool lookup on 1 Dec 2026.

| Token | Pool | Liquidity (USD) | Pool created (UTC) | First (UTC) | Last (UTC) | Rows | Missing hours | Duplicates removed (conflicting) | Complete weekends | Usable |
|---|---|---:|---|---|---|---:|---:|---:|---:|---|
| NVDAx | NVDAx / USDC | 2,462,045 | 2026-05-01 00:00 | 2026-05-01 00:00 | 2026-12-01 18:00 | 5,121 | 34 | 0 (0) | 22 / 31 | Yes |
| TSLAx | TSLAx / USDC | 2,387,050 | 2026-02-11 11:43 | 2026-02-11 11:00 | 2026-12-01 18:00 | 6,998 | 42 | 0 (0) | 28 / 42 | Yes |
| COINx | COINx / USDC | 910,679 | 2026-03-20 09:29 | 2026-03-20 13:00 | 2026-12-01 18:00 | 3,859 | 2,291 | 0 (0) | 1 / 37 | Yes |
| AAPLx | AAPLx / USDC | 317,721 | 2025-06-27 14:22 | 2025-06-27 14:00 | 2026-12-01 18:00 | 11,130 | 1,403 | 0 (0) | 14 / 75 | Yes |
| CRCLx | CRCLx / USDC | 2,531,054 | 2026-02-11 12:03 | 2026-02-11 12:00 | 2026-12-01 18:00 | 7,034 | 5 | 0 (0) | 38 / 42 | Yes |
| AMZNx | AMZNx / USDC | 394,917 | 2025-07-01 23:25 | 2025-07-01 23:00 | 2026-12-01 18:00 | 10,566 | 1,862 | 0 (0) | 2 / 74 | Yes |
| MSTRx | MSTRx / SOL | 537,424 | 2026-05-01 00:00 | 2026-05-01 00:00 | 2026-12-01 18:00 | 5,041 | 114 | 0 (0) | 9 / 31 | Yes |
| GOOGLx | GOOGLx / USDC | 1,363,921 | 2025-07-19 13:37 | 2025-07-19 15:00 | 2026-12-01 18:00 | 10,431 | 1,573 | 0 (0) | 8 / 71 | Yes |
| HOODx | HOODx / USDC | 972,906 | 2025-07-03 16:19 | 2025-07-03 16:00 | 2026-12-01 16:00 | 6,953 | 5,432 | 0 (0) | 1 / 74 | Yes |
| METAx | METAx / USDC | 901,435 | 2025-08-12 15:31 | 2025-08-12 15:00 | 2026-12-01 18:00 | 8,779 | 2,649 | 0 (0) | 5 / 68 | Yes |
| PFEx | PFEx / USDC | 1,961 | 2026-10-07 09:38 | 2026-10-07 13:00 | 2026-12-01 17:00 | 158 | 1,167 | 0 (0) | 0 / 8 | No |
| MCDx | MCDx / USDC | 416,137 | 2025-09-06 10:40 | 2025-09-06 13:00 | 2026-12-01 18:00 | 4,633 | 6,197 | 0 (0) | 1 / 64 | Yes |
| AMDx | AMDx / USDC | 11,426 | 2026-05-07 20:49 | 2026-05-07 20:00 | 2026-10-31 07:00 | 404 | 3,832 | 0 (0) | 0 / 25 | Yes |
| MSFTx | MSFTx / USDC | 348,913 | 2026-09-11 06:13 | 2026-09-11 06:00 | 2026-12-01 18:00 | 1,957 | 0 | 0 (0) | 12 / 12 | Yes |
| GMEx | GMEx / USDC | 326,045 | 2026-08-09 12:33 | 2026-08-09 13:00 | 2026-12-01 18:00 | 2,537 | 205 | 0 (0) | 3 / 16 | Yes |
| SPYx | SPYx / USDC | 1,967,689 | 2026-02-11 11:14 | 2026-02-11 11:00 | 2026-12-01 18:00 | 6,518 | 522 | 0 (0) | 13 / 42 | Yes |
| QQQx | QQQx / USDC | 2,303,696 | 2026-05-01 00:03 | 2026-05-01 00:00 | 2026-12-01 18:00 | 5,098 | 57 | 0 (0) | 14 / 31 | Yes |

## Things that look strange

- **PFEx pool data is unusable.** Its biggest Solana pool (PFEx / USDC) held $1,961 of liquidity, so its candles reflect very few trades. Use the token price only.
- AMDx: biggest Solana pool held only $11,426 of liquidity.
- Pool history starts well after token history for: NVDAx (pool from 2026-05-01), TSLAx (pool from 2026-02-11), COINx (pool from 2026-03-20), CRCLx (pool from 2026-02-11), MSTRx (pool from 2026-05-01), METAx (pool from 2025-08-12), PFEx (pool from 2026-10-07), MCDx (pool from 2025-09-06), AMDx (pool from 2026-05-07), MSFTx (pool from 2026-09-11), GMEx (pool from 2026-08-09), SPYx (pool from 2026-02-11), QQQx (pool from 2026-05-01). The biggest pool today is newer than the token; older pools were not downloaded.
- Token price gaps longer than 24 hours: PFEx 30 gaps, longest 69 hours (about 2.9 days) ending 2026-07-06 05:00; AMDx 4 gaps, longest 43 hours (about 1.8 days) ending 2026-02-12 10:00; GMEx 11 gaps, longest 2,341 hours (about 97.5 days) ending 2025-10-20 09:00; QQQx 1 gap, longest 25 hours (about 1.0 days) ending 2025-07-04 01:00.
- AMDx pool: last candle 2026-10-31 07:00 UTC, so no trades recorded since then.

## Spikes

A **spike** is an hour more than 15% away from the median of the surrounding 6 hours (3 before and 3 after, the hour itself left out) that is back within 5% of that median in one of the next 2 hours. A move that does not come back is not a spike. Nothing is deleted: both clean files have an `is_spike` column, and `pool_hourly.csv` also has `spike_has_volume` (filled only for spikes). Pool spikes use the candle's close.

Hours with fewer than 2 of the 6 surrounding hours present cannot be judged and are never marked as spikes; they are counted as "not judged".

| Token | Type | Token spikes | Token hours not judged | Pool spikes | Pool spikes with volume | Pool hours not judged |
|---|---|---:|---:|---:|---:|---:|
| NVDAx | stock | 0 | 0 | 0 | 0 | 0 |
| TSLAx | stock | 0 | 0 | 0 | 0 | 0 |
| COINx | stock | 0 | 0 | 0 | 0 | 162 |
| AAPLx | stock | 0 | 0 | 1 | 1 | 43 |
| CRCLx | stock | 0 | 0 | 0 | 0 | 0 |
| AMZNx | stock | 4 | 0 | 10 | 10 | 81 |
| MSTRx | stock | 0 | 0 | 0 | 0 | 0 |
| GOOGLx | stock | 0 | 0 | 0 | 0 | 69 |
| HOODx | stock | 1 | 0 | 1 | 1 | 547 |
| METAx | stock | 1 | 0 | 2 | 2 | 163 |
| PFEx | stock | 1 | 0 | 1 | 1 | 72 |
| MCDx | stock | 0 | 0 | 0 | 0 | 662 |
| AMDx | stock | 1 | 0 | 20 | 20 | 148 |
| MSFTx | stock | 2 | 0 | 0 | 0 | 0 |
| GMEx | stock | 7 | 0 | 0 | 0 | 4 |
| SPYx | etf | 0 | 0 | 0 | 0 | 21 |
| QQQx | etf | 2 | 0 | 0 | 0 | 0 |
| **Total** | | 19 | 0 | 35 | 35 | 1,972 |

- **`spike_has_volume` cannot tell spikes apart yet.** CoinGecko leaves out hours with no trades, so every pool candle has volume, and every pool spike shows `True`. Telling a real thin trade from a data error would need trade-level data or the size of the volume.
- **Launch-week swings the spike rule does not catch.** In the first 7 days of data, leaving out hours already marked as spikes, the highest value was more than 1.5 times the lowest for: AMZNx token (219.23 to 891.58); AMZNx pool (188.21 to 3,224.57). These swings lasted several hours, so most of those hours are not marked as spikes.

**5 biggest token price spikes:**

| Token | Time (UTC) | Value | Surrounding median | Away from median |
|---|---|---:|---:|---:|
| QQQx | 2026-04-30 16:00 | 3,798.2777 | 664.9561 | +471.2% |
| QQQx | 2025-07-06 03:00 | 2,006.8172 | 556.9853 | +260.3% |
| HOODx | 2025-07-03 11:00 | 216.2536 | 95.9712 | +125.3% |
| METAx | 2025-07-03 11:00 | 1,158.9403 | 723.3466 | +60.2% |
| GMEx | 2026-07-25 23:00 | 33.0049 | 23.7312 | +39.1% |

**5 biggest pool close spikes:**

| Token | Time (UTC) | Value | Surrounding median | Away from median | Volume (USD) |
|---|---|---:|---:|---:|---:|
| AMZNx | 2025-07-02 23:00 | 1,063.0083 | 368.6572 | +188.3% | 115.32 |
| AMZNx | 2025-07-01 23:00 | 267.2512 | 1,097.4986 | -75.6% | 9.09 |
| AMZNx | 2025-07-03 19:00 | 399.4733 | 276.2654 | +44.6% | 575.45 |
| AMZNx | 2025-07-05 21:00 | 598.5204 | 919.8809 | -34.9% | 711.28 |
| AMDx | 2026-09-09 20:00 | 616.9102 | 475.5404 | +29.7% | 34,332.78 |

## Launch burn-in

Burn-in covers the first 14 days after each token's first price point, and the first 14 days after the first price point following any token data gap longer than 7 days. It is marked by the `in_burn_in` column in both clean files (nothing is deleted). Pool rows use the token's burn-in windows, not the pool's own creation date, so pool hours before the token's first price point are also in burn-in.

Burn-ins after a data gap: GMEx restarted 2025-10-20 09:00 UTC (burn-in until 2025-11-03 09:00).

The "Burn-in ends" column shows the end of the launch burn-in only.

Complete weekends after burn-in are shown with all hours, and with token spike hours removed (spikes will be excluded from the analysis, which breaks a weekend).

| Token | Type | Burn-in ends (UTC) | Token hours in burn-in | Token complete weekends after burn-in | Same, spike hours removed | Pool hours in burn-in | Pool complete weekends after burn-in |
|---|---|---|---:|---:|---:|---:|---:|
| NVDAx | stock | 2025-07-11 18:00 | 305 | 73 / 73 | 73 / 73 | 0 | 22 / 31 |
| TSLAx | stock | 2025-07-13 12:00 | 316 | 72 / 72 | 72 / 72 | 0 | 28 / 42 |
| COINx | stock | 2025-07-14 14:00 | 336 | 72 / 72 | 72 / 72 | 0 | 1 / 37 |
| AAPLx | stock | 2025-07-11 17:00 | 302 | 73 / 73 | 73 / 73 | 274 | 13 / 73 |
| CRCLx | stock | 2025-07-14 18:00 | 336 | 72 / 72 | 72 / 72 | 0 | 38 / 42 |
| AMZNx | stock | 2025-07-18 14:00 | 336 | 72 / 72 | 72 / 72 | 389 | 1 / 72 |
| MSTRx | stock | 2025-07-14 19:00 | 336 | 72 / 72 | 72 / 72 | 0 | 9 / 31 |
| GOOGLx | stock | 2025-07-15 14:00 | 336 | 72 / 72 | 72 / 72 | 0 | 8 / 71 |
| HOODx | stock | 2025-07-16 14:00 | 336 | 72 / 72 | 72 / 72 | 265 | 1 / 72 |
| METAx | stock | 2025-07-15 15:00 | 336 | 72 / 72 | 72 / 72 | 0 | 5 / 68 |
| PFEx | stock | 2025-12-04 07:00 | 236 | 20 / 52 | 20 / 52 | 0 | 0 / 8 |
| MCDx | stock | 2025-07-21 14:00 | 336 | 71 / 71 | 71 / 71 | 0 | 1 / 64 |
| AMDx | stock | 2026-01-31 09:00 | 336 | 39 / 43 | 38 / 43 | 0 | 0 / 25 |
| MSFTx | stock | 2025-10-13 13:00 | 313 | 55 / 59 | 55 / 59 | 0 | 12 / 12 |
| GMEx | stock | 2025-07-25 05:00 | 414 | 42 / 56 | 39 / 56 | 0 | 3 / 16 |
| SPYx | etf | 2025-07-15 07:00 | 336 | 72 / 72 | 72 / 72 | 0 | 13 / 42 |
| QQQx | etf | 2025-07-15 15:00 | 312 | 72 / 72 | 72 / 72 | 0 | 14 / 31 |

**Launch check.** Hours in the first 30 days of data more than 15% away from the median of the 14 days right after burn-in, for the assets with launch-week swings:

- AMZNx token: reference median 230.89. 51 hours more than 15% away, the last at 2025-07-06 19:00 UTC. Burn-in ends 2025-07-18 14:00 UTC. **All of them fall inside the burn-in.**
- AMZNx pool: reference median 229.86. 120 hours more than 15% away, the last at 2025-07-07 05:00 UTC. Burn-in ends 2025-07-18 14:00 UTC. **All of them fall inside the burn-in.**

## Analysis decisions (1 Dec 2026)

- **Token spikes** are treated as data errors and will be excluded from the analysis.
- **Pool spikes** are kept and tagged. Spikes with trading volume are real but thin trades and may be used for the liquidity warning.
- **Launch burn-in:** for all 17 assets, the first 14 days after the token's first price point are excluded from the analysis (`in_burn_in` is True). One rule for every asset, instead of a fix for AMZNx alone. The spike rule is unchanged.
- **Burn-in after data gaps:** the same 14-day burn-in also applies after any token data gap longer than 7 days, for all assets (added for GMEx's restart after its long gap).
- **GMEx:** the analysis uses only the weekends it has data for.
- **PFEx** is excluded from the main analysis because of the gaps in its token price. Its pool data is unusable.

### Moves above 15% between consecutive rows

These could be stock splits, data errors or real moves. "Gap" is the hours between the two rows; 1 means a move within one hour. "Returned next hour" means the next hour's value was back within 5% of the value before the jump. A split would not return.

| Token | Source | Moves | Within one hour | Returned next hour |
|---|---|---:|---:|---:|
| AAPLx | pool close | 3 | 3 | 1 |
| AMDx | pool close | 91 | 28 | 16 |
| AMDx | token | 3 | 3 | 1 |
| AMZNx | pool close | 37 | 36 | 2 |
| AMZNx | token | 13 | 13 | 0 |
| CRCLx | token | 1 | 1 | 0 |
| GMEx | token | 12 | 11 | 4 |
| GOOGLx | pool close | 1 | 1 | 0 |
| HOODx | pool close | 1 | 1 | 0 |
| HOODx | token | 2 | 2 | 1 |
| MCDx | pool close | 2 | 0 | 0 |
| METAx | pool close | 4 | 3 | 1 |
| METAx | token | 2 | 2 | 1 |
| MSFTx | token | 6 | 6 | 1 |
| NVDAx | pool close | 1 | 1 | 0 |
| PFEx | pool close | 2 | 1 | 0 |
| PFEx | token | 1 | 1 | 1 |
| QQQx | token | 4 | 4 | 2 |
| TSLAx | pool close | 1 | 1 | 0 |

**Token price moves (all):**

| Token | Source | Time (UTC) | From | To | Change | Gap (hours) | Returned next hour |
|---|---|---|---:|---:|---:|---:|---|
| AMDx | token | 2026-02-05 00:00 | 244.5878 | 205.8657 | -15.8% | 1 | No |
| AMDx | token | 2026-05-09 19:00 | 505.7275 | 409.5919 | -19.0% | 1 | Yes |
| AMDx | token | 2026-05-09 20:00 | 409.5919 | 509.1844 | +24.3% | 1 | No |
| AMZNx | token | 2025-07-04 18:00 | 362.7398 | 441.0045 | +21.6% | 1 | No |
| AMZNx | token | 2025-07-04 20:00 | 395.0464 | 478.3557 | +21.1% | 1 | No |
| AMZNx | token | 2025-07-05 01:00 | 553.0613 | 467.8388 | -15.4% | 1 | No |
| AMZNx | token | 2025-07-05 06:00 | 674.4400 | 567.0956 | -15.9% | 1 | No |
| AMZNx | token | 2025-07-05 07:00 | 567.0956 | 731.6781 | +29.0% | 1 | No |
| AMZNx | token | 2025-07-05 08:00 | 731.6781 | 615.6756 | -15.9% | 1 | No |
| AMZNx | token | 2025-07-05 09:00 | 615.6756 | 891.5817 | +44.8% | 1 | No |
| AMZNx | token | 2025-07-05 10:00 | 891.5817 | 725.2874 | -18.7% | 1 | No |
| AMZNx | token | 2025-07-05 11:00 | 725.2874 | 603.4118 | -16.8% | 1 | No |
| AMZNx | token | 2025-07-05 13:00 | 664.1972 | 223.0966 | -66.4% | 1 | No |
| AMZNx | token | 2025-07-05 15:00 | 223.0578 | 422.6553 | +89.5% | 1 | No |
| AMZNx | token | 2025-07-05 16:00 | 422.6553 | 349.7008 | -17.3% | 1 | No |
| AMZNx | token | 2025-07-05 23:00 | 280.2594 | 371.7379 | +32.6% | 1 | No |
| CRCLx | token | 2026-03-02 15:00 | 80.0379 | 92.0976 | +15.1% | 1 | No |
| GMEx | token | 2025-07-11 20:00 | 33.9345 | 25.4243 | -25.1% | 1 | No |
| GMEx | token | 2025-11-20 07:00 | 27.4824 | 20.5000 | -25.4% | 32 | No |
| GMEx | token | 2026-01-20 13:00 | 20.6872 | 29.7625 | +43.9% | 1 | No |
| GMEx | token | 2026-01-20 15:00 | 28.6001 | 22.8092 | -20.2% | 1 | No |
| GMEx | token | 2026-01-21 14:00 | 21.5645 | 25.9347 | +20.3% | 1 | Yes |
| GMEx | token | 2026-01-21 15:00 | 25.9347 | 21.5937 | -16.7% | 1 | No |
| GMEx | token | 2026-07-23 22:00 | 21.3710 | 25.5642 | +19.6% | 1 | Yes |
| GMEx | token | 2026-07-25 22:00 | 16.8894 | 24.8820 | +47.3% | 1 | No |
| GMEx | token | 2026-07-25 23:00 | 24.8820 | 33.0049 | +32.6% | 1 | Yes |
| GMEx | token | 2026-07-26 00:00 | 33.0049 | 24.8052 | -24.8% | 1 | No |
| GMEx | token | 2026-08-03 00:00 | 22.4462 | 26.8846 | +19.8% | 1 | Yes |
| GMEx | token | 2026-08-03 01:00 | 26.8846 | 22.3743 | -16.8% | 1 | No |
| HOODx | token | 2025-07-03 11:00 | 96.6608 | 216.2536 | +123.7% | 1 | Yes |
| HOODx | token | 2025-07-03 12:00 | 216.2536 | 95.2816 | -55.9% | 1 | No |
| METAx | token | 2025-07-03 11:00 | 724.3659 | 1,158.9403 | +60.0% | 1 | Yes |
| METAx | token | 2025-07-03 12:00 | 1,158.9403 | 721.9955 | -37.7% | 1 | No |
| MSFTx | token | 2025-09-29 14:00 | 496.2240 | 630.7954 | +27.1% | 1 | No |
| MSFTx | token | 2025-09-29 15:00 | 630.7954 | 521.2326 | -17.4% | 1 | No |
| MSFTx | token | 2025-10-11 09:00 | 528.5327 | 651.3525 | +23.2% | 1 | No |
| MSFTx | token | 2025-10-11 16:00 | 657.9976 | 547.9156 | -16.7% | 1 | No |
| MSFTx | token | 2026-02-19 21:00 | 400.9069 | 548.6615 | +36.9% | 1 | Yes |
| MSFTx | token | 2026-02-19 22:00 | 548.6615 | 410.8562 | -25.1% | 1 | No |
| PFEx | token | 2026-10-27 02:00 | 30.4553 | 35.4133 | +16.3% | 1 | Yes |
| QQQx | token | 2025-07-06 03:00 | 555.6185 | 2,006.8172 | +261.2% | 1 | Yes |
| QQQx | token | 2025-07-06 04:00 | 2,006.8172 | 557.9618 | -72.2% | 1 | No |
| QQQx | token | 2026-04-30 16:00 | 663.8902 | 3,798.2777 | +472.1% | 1 | Yes |
| QQQx | token | 2026-04-30 17:00 | 3,798.2777 | 663.4089 | -82.5% | 1 | No |

<details>
<summary>Pool close moves (all 143)</summary>

| Token | Source | Time (UTC) | From | To | Change | Gap (hours) | Returned next hour |
|---|---|---|---:|---:|---:|---:|---|
| AAPLx | pool close | 2025-06-30 22:00 | 207.6593 | 239.2451 | +15.2% | 1 | No |
| AAPLx | pool close | 2025-07-03 10:00 | 213.6777 | 255.2515 | +19.5% | 1 | Yes |
| AAPLx | pool close | 2025-07-03 11:00 | 255.2515 | 214.7596 | -15.9% | 1 | No |
| AMDx | pool close | 2026-05-08 08:00 | 366.4866 | 452.6415 | +23.5% | 11 | No |
| AMDx | pool close | 2026-05-09 18:00 | 505.8741 | 409.7202 | -19.0% | 4 | Yes |
| AMDx | pool close | 2026-05-09 19:00 | 409.7202 | 509.3283 | +24.3% | 1 | No |
| AMDx | pool close | 2026-05-10 04:00 | 527.3618 | 435.9111 | -17.3% | 2 | No |
| AMDx | pool close | 2026-05-10 06:00 | 435.9111 | 538.1613 | +23.5% | 2 | No |
| AMDx | pool close | 2026-05-12 04:00 | 544.9244 | 441.3277 | -19.0% | 2 | Yes |
| AMDx | pool close | 2026-05-12 05:00 | 441.3277 | 544.9910 | +23.5% | 1 | No |
| AMDx | pool close | 2026-05-12 09:00 | 544.9206 | 454.3070 | -16.6% | 3 | No |
| AMDx | pool close | 2026-05-12 13:00 | 454.3070 | 544.9913 | +20.0% | 4 | Yes |
| AMDx | pool close | 2026-05-12 14:00 | 544.9913 | 441.4389 | -19.0% | 1 | Yes |
| AMDx | pool close | 2026-05-12 15:00 | 441.4389 | 545.0884 | +23.5% | 1 | Yes |
| AMDx | pool close | 2026-05-12 16:00 | 545.0884 | 432.5179 | -20.7% | 1 | No |
| AMDx | pool close | 2026-05-13 18:00 | 463.8772 | 375.7127 | -19.0% | 8 | No |
| AMDx | pool close | 2026-05-13 21:00 | 375.7127 | 463.7474 | +23.4% | 3 | Yes |
| AMDx | pool close | 2026-05-13 22:00 | 463.7474 | 378.0408 | -18.5% | 1 | No |
| AMDx | pool close | 2026-05-14 00:00 | 378.0408 | 470.1769 | +24.4% | 2 | No |
| AMDx | pool close | 2026-05-14 08:00 | 531.6351 | 430.6213 | -19.0% | 6 | No |
| AMDx | pool close | 2026-05-19 05:00 | 425.3588 | 538.3100 | +26.6% | 67 | No |
| AMDx | pool close | 2026-05-19 11:00 | 538.3100 | 430.6741 | -20.0% | 6 | No |
| AMDx | pool close | 2026-05-26 14:00 | 414.9121 | 512.9468 | +23.6% | 168 | No |
| AMDx | pool close | 2026-05-28 13:00 | 481.6775 | 624.8974 | +29.7% | 3 | No |
| AMDx | pool close | 2026-05-28 17:00 | 659.8894 | 552.1675 | -16.3% | 1 | No |
| AMDx | pool close | 2026-05-31 18:00 | 452.6516 | 558.8554 | +23.5% | 23 | No |
| AMDx | pool close | 2026-06-01 01:00 | 565.8070 | 458.3544 | -19.0% | 2 | No |
| AMDx | pool close | 2026-06-01 09:00 | 458.3544 | 595.0333 | +29.8% | 8 | No |
| AMDx | pool close | 2026-06-02 04:00 | 595.0333 | 475.3988 | -20.1% | 19 | No |
| AMDx | pool close | 2026-06-02 20:00 | 475.3988 | 579.8560 | +22.0% | 16 | No |
| AMDx | pool close | 2026-06-04 15:00 | 579.8560 | 469.9841 | -18.9% | 43 | No |
| AMDx | pool close | 2026-06-07 13:00 | 470.1136 | 380.6908 | -19.0% | 2 | No |
| AMDx | pool close | 2026-06-07 22:00 | 380.6908 | 481.3576 | +26.4% | 9 | No |
| AMDx | pool close | 2026-06-15 02:00 | 453.1300 | 559.1155 | +23.4% | 104 | No |
| AMDx | pool close | 2026-06-17 09:00 | 559.1155 | 458.4921 | -18.0% | 55 | No |
| AMDx | pool close | 2026-06-17 11:00 | 458.4921 | 571.4282 | +24.6% | 2 | No |
| AMDx | pool close | 2026-06-17 14:00 | 571.4282 | 463.3064 | -18.9% | 3 | No |
| AMDx | pool close | 2026-06-22 14:00 | 463.3064 | 566.1545 | +22.2% | 120 | No |
| AMDx | pool close | 2026-06-25 06:00 | 566.1545 | 458.6106 | -19.0% | 64 | No |
| AMDx | pool close | 2026-06-30 16:00 | 458.6106 | 566.0844 | +23.4% | 130 | No |
| AMDx | pool close | 2026-07-06 15:00 | 580.3948 | 430.7441 | -25.8% | 133 | No |
| AMDx | pool close | 2026-07-07 01:00 | 386.7271 | 559.9078 | +44.8% | 6 | No |
| AMDx | pool close | 2026-07-07 15:00 | 481.6184 | 380.4570 | -21.0% | 13 | No |
| AMDx | pool close | 2026-07-07 16:00 | 380.4570 | 454.1150 | +19.4% | 1 | No |
| AMDx | pool close | 2026-07-07 21:00 | 463.8753 | 375.9815 | -18.9% | 3 | No |
| AMDx | pool close | 2026-07-08 14:00 | 420.2286 | 518.8132 | +23.5% | 3 | No |
| AMDx | pool close | 2026-07-10 08:00 | 555.2585 | 458.3720 | -17.4% | 18 | No |
| AMDx | pool close | 2026-07-11 23:00 | 458.3720 | 565.8508 | +23.4% | 39 | No |
| AMDx | pool close | 2026-07-17 14:00 | 572.6304 | 453.2807 | -20.8% | 49 | No |
| AMDx | pool close | 2026-07-21 13:00 | 400.3075 | 548.7724 | +37.1% | 54 | No |
| AMDx | pool close | 2026-07-24 17:00 | 558.9830 | 452.7503 | -19.0% | 22 | No |
| AMDx | pool close | 2026-07-26 02:00 | 452.7503 | 562.1436 | +24.2% | 33 | No |
| AMDx | pool close | 2026-07-27 19:00 | 573.6756 | 464.1497 | -19.1% | 25 | No |
| AMDx | pool close | 2026-07-31 08:00 | 429.1860 | 553.0843 | +28.9% | 35 | No |
| AMDx | pool close | 2026-08-04 20:00 | 585.0134 | 475.7281 | -18.7% | 11 | No |
| AMDx | pool close | 2026-08-16 06:00 | 523.3148 | 442.3700 | -15.5% | 137 | No |
| AMDx | pool close | 2026-08-17 08:00 | 442.3700 | 538.4980 | +21.7% | 26 | No |
| AMDx | pool close | 2026-08-18 15:00 | 564.5268 | 476.4562 | -15.6% | 12 | No |
| AMDx | pool close | 2026-08-25 19:00 | 436.4266 | 544.8102 | +24.8% | 34 | No |
| AMDx | pool close | 2026-09-02 21:00 | 544.8102 | 452.4411 | -17.0% | 194 | No |
| AMDx | pool close | 2026-09-08 07:00 | 404.5515 | 499.4528 | +23.5% | 1 | No |
| AMDx | pool close | 2026-09-08 09:00 | 500.6455 | 409.1320 | -18.3% | 1 | Yes |
| AMDx | pool close | 2026-09-08 10:00 | 409.1320 | 505.6039 | +23.6% | 1 | Yes |
| AMDx | pool close | 2026-09-08 11:00 | 505.6039 | 409.6188 | -19.0% | 1 | No |
| AMDx | pool close | 2026-09-09 01:00 | 487.4155 | 594.3157 | +21.9% | 1 | Yes |
| AMDx | pool close | 2026-09-09 02:00 | 594.3157 | 481.3920 | -19.0% | 1 | No |
| AMDx | pool close | 2026-09-09 20:00 | 475.4805 | 616.9102 | +29.7% | 1 | Yes |
| AMDx | pool close | 2026-09-09 21:00 | 616.9102 | 493.4347 | -20.0% | 1 | No |
| AMDx | pool close | 2026-09-10 13:00 | 493.5387 | 610.5090 | +23.7% | 15 | Yes |
| AMDx | pool close | 2026-09-10 14:00 | 610.5090 | 492.6277 | -19.3% | 1 | No |
| AMDx | pool close | 2026-09-16 22:00 | 463.4851 | 578.3625 | +24.8% | 2 | No |
| AMDx | pool close | 2026-09-17 01:00 | 578.3625 | 481.6395 | -16.7% | 3 | No |
| AMDx | pool close | 2026-09-21 13:00 | 483.0207 | 605.1294 | +25.3% | 4 | No |
| AMDx | pool close | 2026-09-21 15:00 | 617.0745 | 497.1587 | -19.4% | 1 | No |
| AMDx | pool close | 2026-09-22 02:00 | 507.7004 | 621.9822 | +22.5% | 9 | No |
| AMDx | pool close | 2026-09-22 05:00 | 621.6175 | 511.2756 | -17.8% | 1 | Yes |
| AMDx | pool close | 2026-09-22 06:00 | 511.2756 | 633.0020 | +23.8% | 1 | Yes |
| AMDx | pool close | 2026-09-22 07:00 | 633.0020 | 513.0677 | -18.9% | 1 | No |
| AMDx | pool close | 2026-09-23 12:00 | 510.2365 | 630.8399 | +23.6% | 1 | Yes |
| AMDx | pool close | 2026-09-23 13:00 | 630.8399 | 516.9430 | -18.1% | 1 | No |
| AMDx | pool close | 2026-09-23 18:00 | 510.0729 | 631.1609 | +23.7% | 1 | Yes |
| AMDx | pool close | 2026-09-23 19:00 | 631.1609 | 512.8654 | -18.7% | 1 | No |
| AMDx | pool close | 2026-09-25 00:00 | 512.5447 | 633.4490 | +23.6% | 4 | No |
| AMDx | pool close | 2026-09-25 03:00 | 633.4490 | 513.3706 | -19.0% | 3 | No |
| AMDx | pool close | 2026-09-25 07:00 | 520.2790 | 641.1128 | +23.2% | 1 | No |
| AMDx | pool close | 2026-09-25 14:00 | 641.9917 | 518.2738 | -19.3% | 3 | No |
| AMDx | pool close | 2026-09-25 17:00 | 520.6955 | 636.8717 | +22.3% | 1 | No |
| AMDx | pool close | 2026-09-26 00:00 | 636.8717 | 518.8963 | -18.5% | 7 | No |
| AMDx | pool close | 2026-09-27 00:00 | 529.0804 | 658.0301 | +24.4% | 2 | Yes |
| AMDx | pool close | 2026-09-27 01:00 | 658.0301 | 531.3591 | -19.3% | 1 | No |
| AMDx | pool close | 2026-09-27 20:00 | 530.6132 | 661.4125 | +24.7% | 5 | No |
| AMDx | pool close | 2026-09-28 00:00 | 661.4125 | 543.3329 | -17.9% | 4 | No |
| AMDx | pool close | 2026-10-09 19:00 | 543.2673 | 674.0477 | +24.1% | 278 | No |
| AMDx | pool close | 2026-10-15 12:00 | 674.0477 | 551.9015 | -18.1% | 137 | No |
| AMZNx | pool close | 2025-07-02 00:00 | 267.2512 | 1,353.5430 | +406.5% | 1 | No |
| AMZNx | pool close | 2025-07-02 01:00 | 1,353.5430 | 1,088.9847 | -19.5% | 1 | No |
| AMZNx | pool close | 2025-07-02 03:00 | 1,097.4986 | 3,224.5696 | +193.8% | 1 | No |
| AMZNx | pool close | 2025-07-02 04:00 | 3,224.5696 | 1,598.0692 | -50.4% | 1 | No |
| AMZNx | pool close | 2025-07-02 09:00 | 1,791.8392 | 368.1456 | -79.5% | 1 | No |
| AMZNx | pool close | 2025-07-02 10:00 | 368.1456 | 188.2116 | -48.9% | 1 | No |
| AMZNx | pool close | 2025-07-02 11:00 | 188.2116 | 328.6618 | +74.6% | 1 | No |
| AMZNx | pool close | 2025-07-02 15:00 | 314.0700 | 252.4863 | -19.6% | 1 | No |
| AMZNx | pool close | 2025-07-02 20:00 | 301.8773 | 241.8775 | -19.9% | 1 | No |
| AMZNx | pool close | 2025-07-02 23:00 | 229.9013 | 1,063.0083 | +362.4% | 2 | No |
| AMZNx | pool close | 2025-07-03 00:00 | 1,063.0083 | 698.3268 | -34.3% | 1 | No |
| AMZNx | pool close | 2025-07-03 01:00 | 698.3268 | 368.6572 | -47.2% | 1 | No |
| AMZNx | pool close | 2025-07-03 02:00 | 368.6572 | 532.9978 | +44.6% | 1 | No |
| AMZNx | pool close | 2025-07-03 03:00 | 532.9978 | 420.7682 | -21.1% | 1 | No |
| AMZNx | pool close | 2025-07-03 04:00 | 420.7682 | 2,660.8922 | +532.4% | 1 | Yes |
| AMZNx | pool close | 2025-07-03 05:00 | 2,660.8922 | 441.1063 | -83.4% | 1 | No |
| AMZNx | pool close | 2025-07-03 06:00 | 441.1063 | 272.4699 | -38.2% | 1 | No |
| AMZNx | pool close | 2025-07-03 08:00 | 272.1834 | 315.4241 | +15.9% | 1 | No |
| AMZNx | pool close | 2025-07-03 19:00 | 293.9829 | 399.4733 | +35.9% | 1 | No |
| AMZNx | pool close | 2025-07-03 20:00 | 399.4733 | 269.1976 | -32.6% | 1 | No |
| AMZNx | pool close | 2025-07-04 03:00 | 293.6577 | 343.5900 | +17.0% | 1 | No |
| AMZNx | pool close | 2025-07-04 11:00 | 290.7109 | 358.9413 | +23.5% | 1 | No |
| AMZNx | pool close | 2025-07-04 19:00 | 395.0271 | 498.5077 | +26.2% | 1 | No |
| AMZNx | pool close | 2025-07-04 22:00 | 523.6954 | 770.9496 | +47.2% | 1 | No |
| AMZNx | pool close | 2025-07-04 23:00 | 770.9496 | 550.3734 | -28.6% | 1 | No |
| AMZNx | pool close | 2025-07-05 07:00 | 586.2859 | 1,138.7843 | +94.2% | 1 | No |
| AMZNx | pool close | 2025-07-05 08:00 | 1,138.7843 | 810.4741 | -28.8% | 1 | No |
| AMZNx | pool close | 2025-07-05 11:00 | 603.9445 | 704.7017 | +16.7% | 1 | No |
| AMZNx | pool close | 2025-07-05 12:00 | 704.7017 | 822.8168 | +16.8% | 1 | No |
| AMZNx | pool close | 2025-07-05 21:00 | 750.5741 | 598.5204 | -20.3% | 1 | No |
| AMZNx | pool close | 2025-07-05 22:00 | 598.5204 | 1,133.4557 | +89.4% | 1 | No |
| AMZNx | pool close | 2025-07-05 23:00 | 1,133.4557 | 957.7664 | -15.5% | 1 | No |
| AMZNx | pool close | 2025-07-06 02:00 | 961.2947 | 1,202.3821 | +25.1% | 1 | Yes |
| AMZNx | pool close | 2025-07-06 03:00 | 1,202.3821 | 980.5198 | -18.5% | 1 | No |
| AMZNx | pool close | 2025-07-07 00:00 | 1,006.1371 | 269.0390 | -73.3% | 1 | No |
| AMZNx | pool close | 2025-07-07 02:00 | 309.0914 | 261.1977 | -15.5% | 1 | No |
| AMZNx | pool close | 2025-07-07 07:00 | 263.0427 | 219.0036 | -16.7% | 1 | No |
| GOOGLx | pool close | 2026-05-01 23:00 | 329.0397 | 384.7687 | +16.9% | 1 | No |
| HOODx | pool close | 2025-07-04 02:00 | 115.1558 | 97.7392 | -15.1% | 1 | No |
| MCDx | pool close | 2026-02-16 14:00 | 332.4966 | 274.3128 | -17.5% | 32 | No |
| MCDx | pool close | 2026-02-16 20:00 | 274.3128 | 336.7922 | +22.8% | 6 | No |
| METAx | pool close | 2026-02-16 12:00 | 633.2277 | 500.5340 | -21.0% | 1 | No |
| METAx | pool close | 2026-02-16 14:00 | 500.5340 | 640.9113 | +28.0% | 2 | No |
| METAx | pool close | 2026-08-26 05:00 | 574.5787 | 485.4963 | -15.5% | 1 | Yes |
| METAx | pool close | 2026-08-26 06:00 | 485.4963 | 570.4710 | +17.5% | 1 | No |
| NVDAx | pool close | 2026-11-23 13:00 | 135.2593 | 159.6320 | +18.0% | 1 | No |
| PFEx | pool close | 2026-11-23 00:00 | 29.9127 | 35.0644 | +17.2% | 94 | No |
| PFEx | pool close | 2026-11-23 01:00 | 35.0644 | 27.5813 | -21.3% | 1 | No |
| TSLAx | pool close | 2026-06-14 21:00 | 350.4423 | 409.7859 | +16.9% | 1 | No |

</details>

## Failed calls

None.

## Limits

- The token price combines all chains, not only Solana.
- Weekend counts use the regular 16:00 close and 09:30 open. They do not adjust for US market holidays or early closes.
- Volume ranking is a single 24h snapshot across all chains.
- "Biggest pool" is the pool with the most liquidity on 1 Dec 2026, among the first 20 pools CoinGecko returned.
