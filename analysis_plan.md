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

---

## Weeknight extension

Added on 2 Dec 2026, **before** any weeknight number was computed. It is run once, as written here. The weekend findings stay frozen. This extension only adds weeknights to compare with them.

### What was already known when this was written

- All weekend results (v1, v2, v2.1, `findings_summary.md`) and the validation in `validation.md`.
- No weeknight price, move or result had been looked at.

### Data

- `data/clean/token_hourly.csv` only. No API calls and no new data sources (no earnings dates).
- The same 16 assets, with PFEx excluded, and the same market calendar (holidays and early closes) as above.

### Weeknights

A **weeknight** belongs to an asset and a trading day D, where:
- D is a Monday, Tuesday, Wednesday or Thursday and the market is open on D, and
- the next calendar day, D + 1, is a trading day.

Nights where D + 1 is a market holiday are excluded: they are long breaks, not normal nights. Friday to Monday stays in the weekend analysis only. Each night is identified by its date D.

| Symbol | Definition |
|---|---|
| **F_n** | The price at the official close on D: 16:00 New York time, or 13:00 on an early-close day. Same rules as F. |
| **W_n** | The price at **00:00 New York time** on D + 1, which is 05:00 UTC in winter and 04:00 UTC in summer. |
| **M_n** | The price at 10:00 New York time on D + 1: 30 minutes after the open. Same rule as M. |

- **Night move:** m_n = W_n / F_n − 1
- **Next-morning gap:** g_n = M_n / F_n − 1
- **Price:** the token's hourly point at exactly that hour, as before.
- **Exclusions:** the same as before. A row is skipped if F_n, W_n or M_n is missing, a spike or in burn-in, and each skipped row keeps its reason.
- **Note:** in this period the only weekday early closes (24 Dec 2025 and 24 Dec 2026) are each followed by a holiday, so those nights are excluded anyway.

### Primary measures (identical to v2.1, applied to weeknights)

- **Primary 1, fade:** on asset-nights with |m_n| ≥ 0.5%, the median of g_n / m_n and the slope b of g_n = a + b × m_n. Each has a 95% interval, with whether it excludes 0 and whether it excludes 1.
- **Primary 2, overpay:**
  - **Buyer overpay:** the average of (m_n − g_n) for m_n ≥ 1%.
  - **Seller shortfall:** the average of (g_n − m_n) for m_n ≤ −1%.
  - ETFs use 0.5% in place of 1%, as in v2.1.
  - Each has a 95% interval, whether it excludes 0, the number of asset-nights and the number of distinct nights.
- **Comparison:** weeknight minus weekend for each of the 4 measures (median g/m, slope b, overpay, shortfall), with a 95% interval.
  - The weekend side is the v2.1 sample exactly: the included asset-weekends in `results/weekend_panel.csv`, rebuilt from `data/clean` with the frozen v1 code and checked against the committed file.
  - Its point estimates must equal those in v2.1.

### Groups

| Group | Assets | Status |
|---|---|---|
| **All stocks** | All 14 stocks | **Main** |
| ETFs | SPYx, QQQx | Reported separately |
| Five volatile stocks | MSTRx, CRCLx, MSFTx, AMDx, GMEx | **Exploratory.** The group was chosen after seeing the weekend data. |

### Uncertainty

- **Bootstrap clusters are calendar weeks, Monday to Sunday.** A week contains the nights after its Mon–Thu closes, and the weekend whose Saturday falls in it, whose F is that week's Friday close. Weeks are drawn with replacement, and every asset-night and asset-weekend in a drawn week comes with it.
- **For the comparison,** each resample draws one set of weeks and computes both the weeknight and the weekend measure on that same draw, then takes the difference. This allows for the same news moving nights and weekends in the same week.
- Each group and measure is resampled over the weeks that appear in its own sample.
- 5,000 resamples, seed 20261201, using the 2.5th and 97.5th percentiles, as before.
- **Too small:** fewer than 30 asset-nights or fewer than 8 distinct nights. A comparison is labelled "too small" if either side is too small (the weekend side by the v2.1 rule).

### Discovery and test

Nights with D before 1 Aug 2026 are the discovery set; nights on or after that date are the test set. The primary measures for all stocks are reported for each set. They are for description only and no decision depends on them.

### Interpretation rules (fixed now)

- **"Weeknight moves fade"** if, for all stocks, the 95% intervals for **both** the median g/m and the slope b lie entirely **below 1**. If only one does, the answer is "no", and the results say which one.
- **"Nights differ from weekends"** is answered **separately for each of the 4 measures**, for all stocks. The answer is "yes" for a measure if its comparison interval excludes 0. There is no single overall verdict.

### Outputs

- `scripts/weeknight_analysis.py`
- `results/weeknights/night_panel.csv`: one row per asset-night, with times, prices, m_n, g_n, flags and any exclusion reason.
- `results/weeknights/primary.csv` and `results/weeknights/comparison.csv`
- `results_weeknights.md`: plain-English summary

### Known limits (written before the run)

- Many earnings reports come out after the close on weeknights. Earnings dates are not used, so big weeknight moves will include earnings nights.
- US stocks can trade overnight on some venues, so the "closed" market on a weeknight is not as closed as on a weekend.
- The night lasts about 8 hours from F_n to W_n, against about 2 days from F to W on a weekend. Weeknight moves are therefore expected to be smaller and the samples above the 1% threshold smaller too.

## Sensitivity check: stale prices (added 3 Dec 2026, after the data check, before computing)

A stock-weekend or stock-night is flagged as possibly stale if any price point the measure uses (F, W and M for weekends; the matching close, night and open points for nights) falls inside a run of 4 or more consecutive hourly points with exactly the same token price. The published results stay the primary results; this check re-runs the primary measures without flagged cases and is reported alongside them, whatever it shows.

Note (3 Dec 2026): to avoid republishing raw CoinGecko prices, the committed panel files now hold m and g as percentages (m_pct, g_pct) instead of prices. Full panels are kept locally. All results were re-run and are byte-identical.
