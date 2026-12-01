# Weekend analysis plan (v1)

Written 1 Dec 2026, before any results were computed. Any later change to these definitions will be recorded in `results.md` with the reason.

## Question

When a tokenized stock moves over the weekend while the US market is shut, how much of that move is still there at Monday's open?

The answer feeds the app's second fact: "how often past weekend moves of this size held until Monday's open".

## Data

- `data/clean/token_hourly.csv`, built by `scripts/build_clean.py`, with data up to 1 Dec 2026 18:00 UTC.
- The token price is CoinGecko's hourly price across all chains.
- There are 16 assets: 14 stocks and 2 ETFs (SPYx, QQQx). PFEx is excluded.
- No API calls are needed.

## Weekends

Each weekend is identified by its **Saturday date**. Every Saturday in the data period is considered, and each asset-weekend is one row.

### Market calendar

All New York times are converted to UTC using New York's daylight-saving rules on that date.

- **Regular hours:** the market opens at 09:30 and closes at 16:00 New York time.
- **Early closes (13:00 New York time):**
  - Fri 28 Nov 2025 and Fri 27 Nov 2026 (the day after Thanksgiving)
  - Wed 24 Dec 2025 and Thu 24 Dec 2026
- **Holidays:**
  - 2025: Fri 4 Jul, Mon 1 Sep, Thu 27 Nov, Thu 25 Dec
  - 2026: Thu 1 Jan, Mon 19 Jan, Mon 16 Feb, Fri 3 Apr, Mon 25 May, Fri 19 Jun, Fri 3 Jul, Mon 7 Sep, Thu 26 Nov, Fri 25 Dec

The 2026 dates were checked against the NYSE holidays page on 1 Dec 2026. The page does not list 2025, so the 2025 dates follow NYSE's standing rules. **Assumption:** the market was open on Fri 26 Dec 2025.

### Prices

The price at a given time is the token's hourly point at exactly that hour. If there is no point at that hour, the price is missing.

| Symbol | Definition |
|---|---|
| **F** | The price at the close of the last trading day before the weekend. This is normally Friday at 16:00 New York time (20:00 UTC in summer, 21:00 UTC in winter). On an early-close day it is 13:00 New York time. **If Friday is a holiday, the Thursday close is used.** |
| **W** | The price at Sunday 20:00 UTC. |
| **M** | The price at 10:00 New York time on the first trading day after the weekend: 30 minutes after the 09:30 open, so 14:00 UTC in summer and 15:00 UTC in winter. **If Monday is a holiday, the next trading day is used.** |
| Checkpoints | Saturday 12:00 UTC and Sunday 12:00 UTC are recorded in the output file. They are **not used** in any metric and do not affect exclusions. |

A **long weekend** is one where the Friday before or the Monday after is a market holiday.

- **Weekend move:** m = W / F − 1
- **Monday gap:** g = M / F − 1

## Exclusions

An asset-weekend is skipped if F, W or M:
- is missing,
- is a spike (`is_spike`), or
- is in burn-in (`in_burn_in`).

PFEx is excluded entirely. Each skipped row keeps its reason in the output file.

## Metrics

Each metric is computed over the asset-weekends in a group. Every asset-weekend counts equally.

1. **Direction hit rate:** the share of asset-weekends where m and g have the same sign (m × g > 0). If m or g is exactly 0, it counts as a miss.
   - Shown overall, and by size of |m|: under 0.5%, 0.5% to under 1%, 1% to under 2%, and 2% or more.
2. **Share kept:**
   - the slope b from an ordinary least-squares fit of g = a + b × m, where b = 1 means the weekend move fully held and b < 1 means part of it faded;
   - also the median of g / m over asset-weekends with |m| ≥ 0.5%.
3. **Baselines:**
   - **3a. Monday up rate:** the share of asset-weekends with g > 0, whatever the weekend did. This is the hit rate of always guessing "up".
   - **3b. Chance hit rate** (added in this plan): the hit rate expected if weekend and Monday directions were unrelated. It equals P(m > 0) × P(g > 0) + P(m < 0) × P(g < 0), and it is the fair comparison for metric 1.
   - **3c. Hit rate minus chance hit rate,** with its own confidence interval.

## Uncertainty

- **95% confidence intervals** come from a bootstrap that resamples **whole weekends**. Saturday dates are drawn with replacement, and every asset row for a drawn weekend comes with it. This allows for all assets moving together on the same weekend.
- **5,000 resamples**, fixed random seed 20261201, using the 2.5th and 97.5th percentiles.
- Each group is resampled using its own weekends.

## Groups

Every metric is reported for:
- all assets,
- stocks only,
- ETFs only,
- normal weekends,
- long weekends,
- the discovery set: weekends with Saturday **before** 1 Aug 2026,
- the test set: weekends with Saturday **on or after** 1 Aug 2026. Saturday 1 Aug 2026 belongs to the test set.

The hit rate by move size is reported for all assets, the discovery set and the test set.

## Decision rules (fixed before seeing results)

- **The weekend move adds information** if, for all assets, the 95% interval for "hit rate minus chance hit rate" (3c) is entirely above 0, **and** the 95% interval for b is entirely above 0.
- **The test set agrees with the discovery set** if the test set's hit rate and b each fall inside the discovery set's 95% interval.
- **Too small to interpret:** any group or bucket with fewer than 30 asset-weekends, or fewer than 8 distinct weekends, is reported but labelled as such. The long-weekend group is expected to be small, with about 8 weekends.

## Outputs

- `scripts/weekend_analysis.py`
- `results/weekend_panel.csv`: one row per asset-weekend, with times, prices, m, g, flags and any exclusion reason
- `results/metrics.csv`: one row per group and metric, with the estimate, 95% interval, number of asset-weekends and number of weekends
- `results/hit_rate_by_bucket.csv`
- `results.md`: plain-English summary

## Known limits

- The token price combines all chains, so it is not a Solana-only price.
- The test is about the token's own price at Monday's open, not the official NASDAQ open. Official prices are kept for private validation and are not used here.
- Assets are not independent on the same weekend. The weekend bootstrap allows for this, but 16 assets on one weekend do not count as 16 independent observations.

---

## v2.1 primary measures

Added on 1 Dec 2026, **after** the v1 and v2 results were seen, and committed before v2.1 was run. Only these measures decide the app wording. Everything else in v2 is secondary and stays as it is, except that within move-size buckets the slope b is dropped and the median g/m is used instead.

### What was already known when this was written

- The v1 and v2 results (`results.md`, `results_v2.md`).
- The "five volatile stocks" group was chosen because these five supplied 87 of the 128 asset-weekends with moves of 2% or more in v2.
- An exploratory check of a related question was run just before this section was written. For up weekends, it looked at how often M was below W, and the median of M / W − 1. It is close to Primary 2, but it uses medians rather than the average and is measured relative to W rather than F.

### Data and method

- The same 1,081 included asset-weekends as v1 and v2 (`results/weekend_panel.csv`).
- m, g, F, W and M are as defined above.
- 95% intervals come from the same bootstrap: whole weekends resampled, 5,000 resamples, seed 20261201.
- The same "too small" rule applies: fewer than 30 asset-weekends or fewer than 8 distinct weekends.

### Groups

Each primary measure is reported separately for:

| Group | Assets |
|---|---|
| All stocks | All 14 stocks (PFEx excluded, as before) |
| Five volatile stocks | MSTRx, CRCLx, MSFTx, AMDx, GMEx |
| Other stocks | NVDAx, TSLAx, COINx, AAPLx, AMZNx, GOOGLx, HOODx, METAx, MCDx |
| ETFs | SPYx, QQQx |

### Primary 1: fade (share of the weekend move kept at Monday's open)

- **Sample:** asset-weekends with |m| ≥ 0.5%, in both directions.
- **Measures:**
  - the median of g / m;
  - the slope b from an ordinary least-squares fit of g = a + b × m, fitted on the **same |m| ≥ 0.5% sample**.
- **Report:** each estimate with its 95% interval, and whether the interval **excludes 0** and whether it **excludes 1**.
- **Reading:**
  - excludes 1 and is below it: part of the weekend move typically faded by Monday;
  - excludes 0 and is above it: part of the move typically remained;
  - an interval that includes 1 cannot rule out that the whole move held;
  - an interval that includes 0 cannot rule out that none of it held.

### Primary 2: weekend overpay

- **Up weekends:** asset-weekends with m ≥ 1%. The measure is the **average of (m − g)**, which equals (W − M) / F: how much more someone buying at Sunday 20:00 UTC paid than the Monday price M, as a % of the Friday close. A positive value means the Sunday buyer paid more.
- **Down weekends:** asset-weekends with m ≤ −1%. The measure is the **average of (g − m)**, which equals (M − W) / F: how far below the Monday price M someone selling at Sunday 20:00 UTC sold, as a % of the Friday close. A positive value means the Sunday seller got less.
- **ETFs** use 0.5% in place of 1% (m ≥ 0.5% and m ≤ −0.5%), because ETFs rarely move 1% over a weekend.
- **Report:** each average with its 95% interval, whether the interval excludes 0, the number of asset-weekends and the number of distinct weekends.
- **Reading:** if the interval is entirely above 0, Sunday buyers (or sellers) were on average worse off than if they had traded at Monday's price.

### Notes

- M is the token's own price 30 minutes after the official open, not the NASDAQ opening price.
- The measures ignore fees and the price impact of the trade itself.
