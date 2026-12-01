# Weekend analysis v2: results

Run on 1 Dec 2026. Script: `scripts/weekend_analysis_v2.py`. Numbers: `results/v2/metrics_v2.csv` and `results/v2/discovery_vs_test_v2.csv`.

v1 (`results.md`, `results/*.csv`) is unchanged. v2 uses exactly the same 1,081 asset-weekends (16 assets, 73 weekends) and the same bootstrap: whole weekends resampled, 5,000 resamples, seed 20261201. It reproduces v1's headline numbers exactly.

## Changes made after seeing v1, and why

These were **not** in `analysis_plan.md`. They were agreed on 1 Dec 2026 after the v1 results were seen.

| Change | Reason |
|---|---|
| 1. The test set is compared with the discovery set using the **difference** between them, with a 95% interval, instead of checking whether the test estimate falls inside the discovery interval. | With only 18 test weekends, a single test estimate can easily land outside the discovery interval by chance. |
| 2. An **"always guess up"** baseline is added (the share of asset-weekends with Monday's gap g > 0), with "hit rate minus always up" and its interval. | In v1, always guessing "up" was right 56.8% of the time, close to the weekend signal's 59.6%. Beating a coin flip is not enough. |
| 3. Every result is **split by weekend direction**: up weekends (m > 0) and down weekends (m < 0). | To see whether down weekends beat "always up". |
| 4. A **full table for each move-size bucket**, with 2% or more as its own row. | Needed for the app wording for large moves. |
| 5. The same tables for **stocks and ETFs**. | |

Two method notes:
- **Up weekends:** following the weekend move and always guessing "up" are the same guess, so on up weekends the two hit rates are identical by definition. Only **down weekends** can show whether the weekend move beats "always up".
- **Discovery vs test:** the two sets share no weekends, so each bootstrap draw resamples discovery weekends and test weekends separately, then takes the difference.

The 1 asset-weekend with a weekend move of exactly 0 appears in the "all" results only.

## The 2% or more bucket (for the app wording)

| | Result (95% interval) |
|---|---|
| Asset-weekends / distinct weekends | 128 / 53 (95 up weekends, 33 down weekends) |
| Hit rate: Monday kept the weekend's direction | **67.2%** (55.2% to 77.5%) |
| Always guess up | 58.6% (44.5% to 71.4%) |
| Hit rate minus always up | +8.6 points (−1.8 to +20.4): **includes 0** |
| Share of the move still there at Monday's open (median g/m) | **0.43** (0.10 to 0.83) |
| Slope b | 0.46 (0.16 to 0.83) |

- **Down weekends of 2% or more** (33 asset-weekends, 17 weekends): the hit rate is 66.7% (44.4% to 82.6%), against 33.3% for always up. The difference is +33.3 points (−11.1 to +65.2), so the interval includes 0.
- **Concentration:** 87 of the 128 rows come from five volatile tokens: MSTRx 24, CRCLx 21, MSFTx 17, AMDx 14 and GMEx 11. ETFs contribute only 3 rows. One weekend, 14 Nov 2026, supplies 6 of the 33 down rows.

In plain words: large weekend moves kept their direction about **2 times in 3**, and typically **a little under half** of the move was still there at Monday's open. But in this sample, large moves are **not clearly better than always guessing "up"**, and the result mostly reflects a handful of volatile stocks.

## 1. Discovery vs test (difference with 95% interval)

| Move size | Measure | Discovery | Test | Difference (discovery minus test) | Includes 0? | Test weekends |
|---|---|---:|---:|---|---|---:|
| All sizes | Hit rate | 60.4% | 57.3% | +3.1 pts (−7.4 to +13.6) | Yes | 18 |
| All sizes | Slope b | 0.36 | 0.92 | −0.56 (−1.35 to +0.50) | Yes | 18 |
| All sizes | Hit minus always up | +4.4 pts | −1.7 pts | +6.1 pts (−8.6 to +20.7) | Yes | 18 |
| 1% to 2% | Hit rate | 74.3% | 53.8% | +20.5 pts (−4.1 to +41.1) | Yes | 13 |
| 2% or more | Hit rate | 64.7% | 72.1% | −7.4 pts (−28.4 to +26.8) | Yes | 14 |
| 2% or more | Slope b | 0.28 | 1.02 | −0.74 (−2.68 to +0.63) | Yes | 14 |

- **Result:** with the difference rule, **the test set does not disagree with the discovery set** on any main measure. Every interval includes 0.
- **Caution:** the intervals are wide, so this means "no evidence of a change", not "confirmed the same".
- **One exception, among 40 comparisons:** the slope for down weekends of 0.5% to 1%. The test set has 23 asset-weekends from 10 weekends there, and its slope of 6.31 is not believable (see "Definitions to discuss" below). With this many comparisons, one or two intervals are expected to exclude 0 by chance alone.
- The full table, including the direction splits, is in `results/v2/discovery_vs_test_v2.csv`.

## 2 and 4. By move size, all assets, with the "always up" baseline

| Move size | Asset-weekends | Weekends | Hit rate | Always up | Hit minus always up (points) | Slope b | Median g/m |
|---|---:|---:|---|---|---|---|---|
| Under 0.5% | 550 | 72 | 56.0% (51.5 to 60.7) | 54.5% (47.5 to 61.8) | +1.5 (−5.9 to +9.0) | 1.40 (0.66 to 2.18) | n/a |
| 0.5% to 1% | 251 | 69 | 57.8% (50.4 to 65.0) | 61.4% (53.2 to 68.8) | −3.6 (−11.8 to +4.4) | 0.40 (0.02 to 0.77) | 0.32 (0.01 to 0.82) |
| 1% to 2% | 152 | 53 | 69.1% (58.6 to 79.7) | 55.9% (43.6 to 67.5) | +13.2 (−1.3 to +29.3) | 0.69 (0.30 to 1.16) | 0.68 (0.24 to 1.02) |
| **2% or more** | 128 | 53 | 67.2% (55.2 to 77.5) | 58.6% (44.5 to 71.4) | +8.6 (−1.8 to +20.4) | 0.46 (0.16 to 0.83) | 0.43 (0.10 to 0.83) |
| All sizes | 1,081 | 73 | 59.6% (55.3 to 64.0) | 56.8% (51.0 to 62.7) | +2.8 (−3.0 to +8.6) | 0.51 (0.24 to 0.88) | 0.52 (0.21 to 0.78) |

The median g/m is only defined for moves of 0.5% or more (as in the plan), so it is n/a for the smallest bucket.

**Against "always up", no bucket's interval is entirely above 0.** The weekend move beats a coin flip (v1), but in this sample it does not clearly beat always guessing "up". Moves of 1% to 2% come closest.

## 3. By weekend direction (all assets)

**Down weekends.** This is the only real test against "always up".

| Move size | Asset-weekends | Weekends | Hit rate | Always up | Hit minus always up (points) | Slope b | Median g/m |
|---|---:|---:|---|---|---|---|---|
| Under 0.5% | 246 | 68 | 51.6% (43.3 to 60.1) | 48.4% (39.9 to 56.7) | +3.3 (−13.5 to +20.3) | 1.70 (0.51 to 2.93) | n/a |
| 0.5% to 1% | 91 | 39 | 45.1% (34.4 to 56.2) | 54.9% (43.8 to 65.6) | −9.9 (−31.1 to +12.4) | 2.00 (0.06 to 4.00) | −0.26 (−0.56 to 0.35) |
| 1% to 2% | 60 | 24 | 66.7% (48.1 to 86.4) | 33.3% (13.6 to 51.9) | +33.3 (−3.9 to +72.7) | −0.20 (−2.55 to 5.00) | 0.54 (−0.01 to 1.31) |
| **2% or more** | 33 | 17 | 66.7% (44.4 to 82.6) | 33.3% (17.4 to 55.6) | +33.3 (−11.1 to +65.2) | 0.93 (0.26 to 2.09) | 0.46 (−0.14 to 0.78) |
| All sizes | 430 | 70 | 53.5% (46.2 to 60.9) | 46.5% (39.1 to 53.8) | +7.0 (−7.7 to +21.8) | 0.54 (0.06 to 0.74) | 0.28 (−0.18 to 0.69) |

**Up weekends.** Here the hit rate equals the always-up rate by definition.

| Move size | Asset-weekends | Weekends | Hit rate (= always up) | Slope b | Median g/m |
|---|---:|---:|---|---|---|
| Under 0.5% | 303 | 67 | 59.7% (51.4 to 68.0) | 1.11 (−0.55 to 2.81) | n/a |
| 0.5% to 1% | 160 | 59 | 65.0% (55.1 to 74.4) | −2.39 (−4.90 to 0.21) | 0.76 (0.13 to 1.39) |
| 1% to 2% | 92 | 41 | 70.7% (57.1 to 81.9) | 0.87 (−0.71 to 2.64) | 0.75 (0.22 to 1.30) |
| **2% or more** | 95 | 44 | 67.4% (52.8 to 79.5) | 0.31 (−0.10 to 1.44) | 0.40 (0.06 to 0.96) |
| All sizes | 650 | 72 | 63.7% (56.8 to 70.5) | 0.42 (0.05 to 1.01) | 0.64 (0.22 to 0.95) |

**Do down weekends beat "always up"?**
- **Overall: not clearly.** 53.5% against 46.5%, a difference of +7.0 points (−7.7 to +21.8).
- **Down moves of 1% or more:** the weekend direction held about 2 times in 3, against 1 in 3 for "always up", but both intervals include 0. There are only 24 and 17 distinct weekends.
- **Down moves of 0.5% to 1%:** following the weekend did *worse* than "always up" (45.1% against 54.9%), though that interval also includes 0.
- **Size of the move kept:** on down weekends a smaller share of the move remained by Monday (median 0.28) than on up weekends (0.64). The intervals overlap.

## 5. Stocks vs ETFs (all directions)

**Stocks (14 assets)**

| Move size | Asset-weekends | Weekends | Hit rate | Always up | Hit minus always up (points) | Slope b | Median g/m |
|---|---:|---:|---|---|---|---|---|
| Under 0.5% | 453 | 71 | 55.6% (50.7 to 60.5) | 53.4% (46.4 to 60.4) | +2.2 (−5.6 to +10.2) | 1.59 (0.72 to 2.54) | n/a |
| 0.5% to 1% | 215 | 69 | 55.8% (48.1 to 63.1) | 59.5% (51.2 to 67.2) | −3.7 (−12.7 to +4.8) | 0.36 (−0.06 to 0.78) | 0.30 (−0.19 to 0.82) |
| 1% to 2% | 144 | 52 | 68.1% (57.3 to 78.7) | 53.5% (41.1 to 64.5) | +14.6 (0.0 to +30.3) | 0.70 (0.30 to 1.17) | 0.68 (0.19 to 1.28) |
| **2% or more** | 125 | 53 | 66.4% (54.8 to 76.5) | 57.6% (44.3 to 70.1) | +8.8 (−1.8 to +20.7) | 0.46 (0.16 to 0.83) | 0.41 (0.10 to 0.79) |
| All sizes | 937 | 73 | 59.0% (54.8 to 63.3) | 55.4% (49.8 to 61.1) | +3.6 (−2.1 to +9.4) | 0.50 (0.23 to 0.87) | 0.48 (0.16 to 0.77) |

For stocks with moves of 1% to 2%, the lower end of the interval is exactly 0, so it does not clearly exclude 0.

**ETFs (SPYx, QQQx)**

| Move size | Asset-weekends | Weekends | Hit rate | Always up | Hit minus always up (points) | Slope b | Median g/m |
|---|---:|---:|---|---|---|---|---|
| Under 0.5% | 97 | 58 | 57.7% (47.6 to 67.7) | 59.8% (47.5 to 71.6) | −2.1 (−15.6 to +11.2) | 0.52 (−0.11 to 1.23) | n/a |
| 0.5% to 1% | 36 | 30 | 69.4% (52.5 to 84.6) | 72.2% (55.0 to 88.6) | −2.8 (−25.0 to +18.9) | 0.60 (0.18 to 0.97) | 0.67 (0.12 to 1.14) |
| 1% to 2% (too small) | 8 | 7 | 87.5% | 100.0% | −12.5 | 0.39 | 0.73 |
| **2% or more** (too small) | 3 | 2 | 100.0% | 100.0% | 0.0 | −1.16 | 2.28 |
| All sizes | 144 | 72 | 63.2% (53.5 to 72.2) | 66.0% (55.6 to 75.7) | −2.8 (−15.3 to +9.0) | 0.79 (0.38 to 1.41) | 0.76 (0.22 to 1.02) |

- **ETFs rarely move 1% or more over a weekend:** 11 asset-weekends in total. So there is no basis for a large-move statement about ETFs.
- **ETF down weekends** (50 asset-weekends, 32 weekends): the hit rate is 46.0% against 54.0% for always up.
- **Stock down weekends** (380 asset-weekends, 69 weekends): the hit rate is 54.5% against 45.5% for always up, a difference of +8.9 points (−4.8 to +23.1).
- The full direction splits for stocks and ETFs are in `results/v2/metrics_v2.csv`.

## Surprises

1. **The weekend move does not clearly beat "always up" anywhere.** v1 showed it beats a coin flip. v2 shows that in this sample most of that edge can come from Monday usually being up. The period was mostly rising, so "always up" did well. It may not do as well in a falling market.
2. **Medium down moves (0.5% to 1%) went the wrong way more often than not:** 45.1% hit rate, although the interval includes 50%.
3. **For large moves, less than half of the move typically remains:** the median share kept is 0.43, compared with 0.52 for all moves of 0.5% or more.
4. **The large-move result rests on a few tokens.** Five volatile stocks supply two thirds of the 2%+ rows.

## Definitions to discuss (not changed)

1. **The slope b inside a size bucket or direction is unreliable.**
   - Cutting the data by move size or direction leaves a narrow range of m, and the slope then swings wildly: −2.39 for up weekends of 0.5% to 1%, and 6.31 in one test-set cell.
   - It was reported as requested. I suggest that **within buckets, the share kept should use the median g/m only, and b should be kept for the all-sizes groups.**
2. **Many comparisons:** v2 produces over 100 intervals. A few will exclude 0 by chance. I suggest choosing in advance the one or two comparisons that decide the app wording, and treating the rest as background.
3. **The "always up" baseline depends on the period.** It does well in a rising market. If the app compares against it, the comparison will change as the market changes.

## Limits

The limits are the same as in v1:
- The token price is across all chains.
- M is the token's own price, not the official open.
- There are 73 weekends over one mostly rising period.
- The 2025 holidays follow NYSE's standing rules.
