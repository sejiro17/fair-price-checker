# Sensitivity check: stale prices

Run 3 Dec 2026 with `scripts/sensitivity_stale.py`, applying the rule added to `analysis_plan.md` on the same day,
before computing ("Sensitivity check: stale prices"). The published results stay the primary results; this
re-runs the primary measures without flagged cases. Frozen functions, same bootstrap (5,000 resamples of whole
weekends or weeks, seed 20261201) and thresholds. All stocks. Percentages and ratios only.

Rule: a stock-weekend or stock-night is flagged if F, W or M falls inside a run of 4 or more consecutive hourly
points with exactly the same token price (consecutive = one hour apart, a missing hour ends a run; price compared
exactly as stored).

## Runs of 4 or more identical hourly prices in the cleaned data

| Token | Hours in runs | Runs | First | Last |
|---|---:|---:|---|---|
| AAPLx | 8 | 1 | 30 Jun 2025 12:00 | 30 Jun 2025 19:00 |
| GMEx | 893 | 65 | 20 Oct 2025 09:00 | 31 Dec 2025 23:00 |
| MSFTx | 4 | 1 | 19 Oct 2025 09:00 | 19 Oct 2025 12:00 |
| PFEx | 286 | 44 | 20 Nov 2025 11:00 | 31 Dec 2025 14:00 |
| QQQx | 8 | 1 | 02 Jul 2025 17:00 | 03 Jul 2025 00:00 |

## Flagged cases

- Weekends: 1 of 937 included stock-weekends flagged (GMEx 1); in the published samples: 0 with |m| >= 0.5%, 0 with m >= 1%, 0 with m <= -1%.
- Nights: 17 of 3573 included stock-nights flagged (GMEx 17); in the published samples: 8 with |m| >= 0.5%, 1 with m >= 1%, 3 with m <= -1%.
- ETFs (not part of the published stock figures): 0 weekends, 0 nights flagged.

## Published figures, current vs without flagged cases

Each cell: estimate (95% range; rows/weekends or nights).

| Published figure | Current (published) | Without flagged cases |
|---|---|---|
| Seller headline: Sunday sellers after drops of 1% or more | 1.15% (0.49% to 1.76%; 92/29) | 1.15% (0.49% to 1.76%; 92/29) |
| Buyer figure: rallies of 1% or more | 1.00% (-0.05% to 1.92%; 177/59) | 1.00% (-0.05% to 1.92%; 177/59) |
| v2.1 median share of the weekend move kept | 0.48 (0.16 to 0.78; 484/72) | 0.48 (0.16 to 0.78; 484/72) |
| v2.1 slope b | 0.48 (0.20 to 0.84; 484/72) | 0.48 (0.20 to 0.84; 484/72) |
| Weeknight median share kept | 1.03 (0.85 to 1.18; 1528/264) | 1.03 (0.85 to 1.18; 1520/264) |
| Weeknight slope b | 1.08 (0.97 to 1.20; 1528/264) | 1.08 (0.97 to 1.20; 1520/264) |
| Night minus weekend, median share kept | 0.54 (0.20 to 0.90; 484/72) | 0.54 (0.20 to 0.90; 484/72) |
| Scatter | 937 dots, 484 in the fit | 936 dots, 484 in the fit |

## Reading

- Seller headline shift: +0.00 percentage points; range without flagged cases 0.49% to 1.76%. Stop rule not met: the range does not include zero and the shift is under 0.3 points.
- Limit of the rule: it catches prices that repeat exactly. It does not catch a feed that creeps by tiny amounts
  each hour, as AMDx's did in early 2026 (see `data_check_nov2026.md`, section 6), so AMDx's stale stretch is
  not flagged here.
