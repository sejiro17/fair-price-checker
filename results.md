# Weekend analysis v1: results

Run on 1 Dec 2026, following `analysis_plan.md` (commit `c6cbb34`) with no changes. Data: hourly token prices up to 1 Dec 2026 18:00 UTC. Script: `scripts/weekend_analysis.py`. Numbers: `results/metrics.csv`, `results/hit_rate_by_bucket.csv`, `results/weekend_panel.csv`.

All intervals are 95% intervals from a bootstrap that resamples whole weekends.

## What went in

| | Count |
|---|---:|
| Asset-weekends considered (17 assets × 75 weekends) | 1,275 |
| Left out: PFEx | 75 |
| Left out: F, W or M missing (mostly before newer tokens existed) | 81 |
| Left out: F, W or M in burn-in | 38 |
| Left out because of a spike | 0 on its own (1 row had a spike, but it was also missing other prices) |
| **Used** | **1,081** (16 assets, 73 weekends, from the Friday close on 11 Jul 2025 to the Monday open on 30 Nov 2026) |

The typical weekend move is small: half of all moves were under 0.49% (median of |m|).

## Main results (all 16 assets)

| Measure | Result | 95% interval |
|---|---:|---|
| **Direction hit rate:** Monday's gap goes the same way as the weekend move | **59.6%** | 55.3% to 64.0% |
| Chance hit rate (if the two directions were unrelated) | 51.3% | 50.0% to 53.3% |
| **Hit rate minus chance** | **+8.2 points** | +4.3 to +12.3 |
| **Share kept, slope b** | **0.51** | 0.24 to 0.88 |
| Share kept, median g/m (moves of 0.5% or more) | 0.52 | 0.21 to 0.78 |
| Monday up rate (any weekend) | 56.8% | 51.0% to 62.7% |

In plain words:
- **Direction:** about 6 times in 10, Monday's open is on the same side of Friday's close as the weekend move. That is about 8 points better than chance.
- **Size:** about **half** of the weekend move is still there at Monday's open, on average. Both measures of share kept agree on this (0.51 and 0.52), but the interval is wide, from about a quarter to almost all of it.

**Decision rule 1 (does the weekend move add information?): Yes.** Both intervals, for hit rate minus chance and for b, are entirely above 0.

### By size of the weekend move

| Weekend move \|m\| | Hit rate | 95% interval | Asset-weekends | Weekends |
|---|---:|---|---:|---:|
| Under 0.5% | 56.0% | 51.5% to 60.7% | 550 | 72 |
| 0.5% to 1% | 57.8% | 50.4% to 65.0% | 251 | 69 |
| 1% to 2% | 69.1% | 58.6% to 79.7% | 152 | 53 |
| 2% or more | 67.2% | 55.2% to 77.5% | 128 | 53 |

Moves of 1% or more held their direction about 2 times in 3. Moves under 1% did little better than chance.

## Splits

| Group | Hit rate | Hit minus chance | Slope b | Monday up rate | Asset-weekends / weekends |
|---|---|---|---|---|---|
| Stocks | 59.0% (54.8 to 63.3) | +8.1 (+4.1 to +12.1) | 0.50 (0.23 to 0.87) | 55.4% | 937 / 73 |
| ETFs | 63.2% (53.5 to 72.2) | +8.3 (−0.5 to +16.9) | 0.79 (0.38 to 1.41) | 66.0% | 144 / 72 |
| Normal weekends | 60.1% (55.5 to 64.7) | +8.4 (+4.1 to +12.7) | 0.52 (0.21 to 0.94) | 58.5% | 957 / 65 |
| Long weekends | 55.6% (44.1 to 65.4) | +7.2 (−2.5 to +15.2) | 0.48 (0.02 to 0.77) | 43.5% | 124 / 8 |

- **ETFs** look a little stronger, but their interval for "hit minus chance" crosses 0. There are only 2 ETFs, so this is not enough to separate them from stocks.
- **Long weekends** have only 8 weekends. They meet the plan's minimum, but only just, so treat this row as weak.

## Discovery set vs test set

| | Discovery (before 1 Aug 2026) | Test (from 1 Aug 2026) |
|---|---|---|
| Asset-weekends / weekends | 793 / 55 | 288 / 18 |
| Hit rate | 60.4% (55.7 to 65.0) | 57.3% (47.9 to 66.7) |
| Hit minus chance | +9.5 (+5.1 to +13.7) | +4.3 (−4.2 to +13.2) |
| Slope b | 0.36 (0.20 to 0.57) | 0.92 (−0.09 to 1.70) |

**Decision rule 2 (does the test set agree?):**
- **Hit rate: agrees.** The test set's 57.3% is inside the discovery interval (55.7% to 65.0%).
- **Slope b: does not agree.** The test set's 0.92 is above the discovery interval (0.20 to 0.57).

So under the rule as written, **the test set does not fully confirm the discovery set.** The test set has only 18 weekends, so its own interval for b is very wide (−0.09 to 1.70) and fits both a small and a full share kept. On these numbers we cannot tell whether the share kept really changed after August 2026 or whether this is noise.

## Surprises

1. **Always guessing "up" nearly matches the weekend signal.** Monday's open was above Friday's close 56.8% of the time, so the rule "always say up" would have been right 56.8% of the time, against 59.6% for following the weekend move. The plan compares with chance (51.3%), which the weekend move clearly beats. The plan does not include a test against "always up", so these figures are not tested.
2. **Small moves carry little signal.** Half of the weekends had moves under 0.5%, and their hit rate (56.0%) is close to the "always up" rate. The signal is mostly in moves of 1% or more.
3. **Long weekends:** Monday was up only 43.5% of the time, against 58.5% on normal weekends. This is based on 8 weekends only.
4. **The spike rule barely mattered here.** No asset-weekend was left out only because of a spike. The spikes fall at hours other than F, W and M.

## Definitions to discuss (not changed)

1. **The test-agreement rule may be too strict for a small test set.** It compares the test set's single estimate with the discovery set's interval. With 18 test weekends, the estimate can easily land outside by chance. A fairer version would check whether the interval for the **difference** between the two sets includes 0. This needs a decision before v2. I have not changed the rule.
2. **The baseline:** the plan's chance hit rate answers "is this better than a coin flip?", but a user could beat a coin flip just by always guessing "up". Adding "hit rate minus always-up rate", with an interval, would test the claim in the app more honestly. Also not changed.

## Limits

- The token price is CoinGecko's price across all chains, not a Solana-only price, and M is the token's price, not the official NASDAQ open.
- There are 73 weekends in total, and assets on the same weekend move together, so the intervals are wide even with 1,081 rows.
- Market holidays for 2025 follow NYSE's standing rules. 26 Dec 2025 is assumed to be a trading day.
- Every result is from one period (Jul 2025 to Nov 2026), in which markets were mostly rising.
