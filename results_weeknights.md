# Weeknight extension: results

Run once on 2 Dec 2026 with `scripts/weeknight_analysis.py`, exactly as pre-registered in `analysis_plan.md` ("Weeknight extension", commit `e0f084f`, committed before any weeknight number was computed). Numbers: `results/weeknights/`. No API calls; `data/clean` only. No definition was changed after the run.

## Headline

**On weeknights, moves did not fade.** On a weekend, about half of the move was still there at Monday's open. On a weeknight, typically **all of it** was still there 30 minutes after the next open, and a little more. Weeknights and weekends differ on all four primary measures for all stocks.

## Sample

- **4,117 asset-nights** were included (all assets), from **273 distinct nights** in **73 calendar weeks**. Stocks alone: 3,573 asset-nights.
- The nights after Monday, Tuesday, Wednesday and Thursday closes each have 980 to 1,086 asset-nights.
- **Excluded:** PFEx (280 asset-nights), points before a token's launch or in its gaps (229 with all three prices missing), burn-in (108 with all three in burn-in), and 26 others, including 1 spike.
- **Weekend side:** the 1,081 included asset-weekends were rebuilt with the frozen code and match `results/weekend_panel.csv` exactly. The weekend point estimates below equal v2.1.

## Primary 1: fade (share of the night move still there at 10:00 New York the next morning)

The sample is asset-nights with |m_n| ≥ 0.5%. 1 means the whole move held, and 0 means none of it did.

| Group | Asset-nights / nights | Median g/m | Excl. 0? | Excl. 1? | Slope b | Excl. 0? | Excl. 1? |
|---|---|---|---|---|---|---|---|
| **All stocks** | 1,528 / 264 | **1.03** (0.85 to 1.18) | Yes | **No** | **1.08** (0.97 to 1.20) | Yes | **No** |
| ETFs | 85 / 64 | 1.05 (0.84 to 1.27) | Yes | No | 0.96 (0.70 to 1.21) | Yes | No |
| Five volatile stocks *(exploratory)* | 661 / 248 | 1.00 (0.80 to 1.15) | Yes | No | 1.03 (0.90 to 1.17) | Yes | No |

## Primary 2: overpay (% of the close on D; positive means the midnight trader was worse off than at M_n)

| Group | Buyer overpay (m_n ≥ 1%) | Asset-nights / nights | Seller shortfall (m_n ≤ −1%) | Asset-nights / nights |
|---|---|---|---|---|
| **All stocks** | **−0.23%** (−0.72% to 0.25%) | 387 / 152 | **−0.30%** (−0.71% to 0.12%) | 425 / 136 |
| ETFs (0.5% threshold) | 0.05% (−0.23% to 0.35%) | 41 / 30 | −0.11% (−0.37% to 0.15%) | 44 / 34 |
| Five volatile stocks *(exploratory)* | −0.05% (−0.66% to 0.53%) | 210 / 126 | −0.40% (−0.85% to 0.09%) | 217 / 118 |

**Every interval includes 0.** On weeknights, buying at midnight after a rise, or selling at midnight after a drop, did not leave people measurably worse off than trading at 10:00 the next morning. The slightly negative averages fit moves that carried on a little overnight, but they are not distinguishable from 0.

## Comparison: weeknight minus weekend

The interval comes from the same draw of calendar weeks for both sides.

| Group | Measure | Weeknight | Weekend (v2.1) | Difference | 95% interval | Differ? |
|---|---|---|---|---|---|---|
| **All stocks** | Median g/m | 1.03 | 0.48 | **+0.54** | +0.20 to +0.90 | **Yes** |
| | Slope b | 1.08 | 0.48 | **+0.60** | +0.23 to +0.91 | **Yes** |
| | Buyer overpay | −0.23% | 1.00% | **−1.23 points** | −2.32 to −0.05 | **Yes** |
| | Seller shortfall | −0.30% | 1.15% | **−1.45 points** | −2.22 to −0.67 | **Yes** |
| ETFs | Median g/m | 1.05 | 0.76 | +0.29 | −0.05 to +0.83 | No |
| | Slope b | 0.96 | 0.77 | +0.19 | −0.44 to +0.67 | No |
| | Buyer overpay | 0.05% | 0.02% | +0.03 points | −0.46 to +0.57 | No |
| | Seller shortfall | −0.11% | 0.52% | −0.63 points | −1.16 to −0.08 | Yes, but **too small** (weekend side: 14 asset-weekends) |
| Five volatile *(exploratory)* | Median g/m | 1.00 | 0.33 | +0.67 | +0.23 to +0.95 | Yes |
| | Slope b | 1.03 | 0.32 | +0.71 | +0.44 to +0.96 | Yes |
| | Buyer overpay | −0.05% | 1.88% | −1.93 points | −3.05 to −0.80 | Yes |
| | Seller shortfall | −0.40% | 1.46% | −1.86 points | −2.88 to −0.76 | Yes |

## Interpretation rules (fixed before the run)

- **"Weeknight moves fade": NO.** For all stocks, neither interval lies below 1: the median g/m runs 0.85 to 1.18, and the slope b runs 0.97 to 1.20. Both estimates are close to 1.
- **"Nights differ from weekends": YES for all 4 measures** (all stocks). Weekend moves faded by about half, and weekend sellers got about 1.2% less than the Monday price. Weekend buyers paid about 1.0% more, though that v2.1 interval included 0. On weeknights, moves held in full, and both averages were close to 0.

## Discovery and test (all stocks, description only)

| Measure | Discovery (before 1 Aug 2026) | Test (from 1 Aug 2026) |
|---|---|---|
| Median g/m | 0.99 (0.79 to 1.15); 1,092 / 200 | 1.12 (0.83 to 1.60); 436 / 64 |
| Slope b | 1.06 (0.92 to 1.19) | 1.16 (0.97 to 1.44) |
| Buyer overpay | 0.01% (−0.53% to 0.54%); 287 / 116 | −0.91% (−1.87% to 0.06%); 100 / 36 |
| Seller shortfall | −0.32% (−0.79% to 0.22%); 296 / 100 | −0.25% (−0.97% to 0.40%); 129 / 36 |

Both periods tell the same story: the move held, and there was no overpay or shortfall.

## Something that looks off: the night window is not a fully closed market

This is reported, not fixed. The definitions were run exactly as written.

- **The window from F_n (16:00) to W_n (midnight) includes the real stock's after-hours session**, which normally runs until 20:00 New York time. Some venues also trade US stocks overnight. So for at least half of the night window, the real share is still trading, and the token at midnight probably reflects real after-hours prices, including earnings reactions. On a weekend, nothing trades.
- **The data fits this.** Night moves were nearly as large as weekend moves (median |m| 0.40% over about 8 hours, against 0.53% over about 2 days), and they held in full. Only 0.1% of nights had a move of exactly 0, so this is not a stale price.
- **What this means for reading the comparison:** "nights differ from weekends" may mainly reflect *whether the real market was trading*, not something about the token itself. That is consistent with the weekend finding: a token's move fades when it has to guess without the real market. **This was not tested.** Testing it would need a different W_n (for example, after the after-hours session ends) or after-hours price data, and either would be a new question with its own plan.

## Limits

- **No earnings dates** were used (as planned), so big weeknight moves include earnings nights.
- **Token prices only** (CoinGecko, all chains). M_n is the token 30 minutes after the open, not the official open.
- **Assets are not independent within a week.** The week bootstrap allows for this, but 73 weeks is still a modest number of independent clusters.
- Fees, spreads and price impact are not included.
