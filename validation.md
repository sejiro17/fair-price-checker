# Validation: token reference prices vs official daily prices

Run on 2 Dec 2026 with `scripts/validate_reference.py`. No API calls. Findings stay frozen (`findings_summary.md`); nothing in the analysis was changed.

**Verdict: VALIDATED.** The overall median absolute close error is **0.126%** (rule: under 0.25%), and the 95th percentile is **0.543%** (rule: under 1.0%). The pass rule was fixed before the script was run.

## Data

- Official daily prices from Nasdaq.com for TSLA, NVDA, AAPL, MSTR and SPY, saved in `data/validation/`. They are used for private validation only. They are not committed and not shown in the app, and this file reports only errors in % and dates, not the official prices themselves.
- Compared with the token prices in `data/clean/token_hourly.csv` (TSLAx, NVDAx, AAPLx, MSTRx, SPYx), from the token launches (late June / early July 2025) to 30 Nov 2026.
- **Error** = token price / official price − 1. "Absolute error" ignores the sign. A positive error means the token was above the official price.

## 1. Cleaning

- All five files have 1,254 rows (2 Dec 2021 to 1 Dec 2026) with one date format (MM/DD/YYYY). The prices for TSLA, NVDA, AAPL and MSTR had `$` signs, which were removed. SPY had none. No rows failed to parse.
- **Split check (overnight jumps over 30%):** one found, **NVDA on 23 Nov 2026** (+33% close to open, +31% close to close), after a −14% day on 20 Nov. This is not a split: a split shows as a drop, and the token matched the official close within 0.4% on every day from 17 to 25 Nov. The token and the official data agree, so this was a real price move in the data. No other jumps were found. The earlier splits (TSLA 2022, NVDA and MSTR 2024) show no jump, so those prices are already split-adjusted, and these are outside our period anyway.
- **Calendar check:** in our period, the official trading days match our market calendar exactly (holidays and early closes in `analysis_plan.md`), for all five assets.

## 2. Close check (our F vs official close)

The token's hourly price at the official close hour (16:00 New York, 13:00 on early-close days), with the same rules as F: points that are missing, spikes or in burn-in are skipped (9 to 11 days per asset, almost all burn-in).

| Asset | Days compared | Median absolute error | 95th percentile | Average signed error |
|---|---|---|---|---|
| TSLA | 349 | 0.08% | 0.30% | −0.01% |
| NVDA | 350 | 0.09% | 0.35% | +0.02% |
| AAPL | 350 | 0.16% | 0.38% | +0.15% |
| MSTR | 349 | 0.14% | 0.62% | +0.10% |
| SPY | 348 | 0.23% | 0.63% | +0.22% |
| **All (pooled)** | **1,746** | **0.13%** | **0.54%** | **+0.10%** |

Worst 5 days (signed error):

- **TSLA:** 2 Oct 2025 (+1.12%), 4 Aug 2025 (−0.87%), 21 Nov 2025 (+0.74%), 18 Sep 2025 (+0.64%), 22 Oct 2026 (+0.51%)
- **NVDA:** 10 Oct 2025 (+0.68%), 30 Sep 2026 (+0.64%), 18 Nov 2025 (+0.60%), 4 Aug 2025 (−0.55%), 5 Nov 2025 (+0.54%)
- **AAPL:** 5 Nov 2026 (+0.52%), 26 Jun 2026 (+0.48%), 10 Jun 2026 (+0.48%), 10 Nov 2026 (+0.48%), 30 Sep 2026 (+0.46%)
- **MSTR:** 18 Nov 2025 (+1.54%), 7 Oct 2025 (+1.21%), 18 Sep 2025 (+1.09%), 29 Oct 2025 (+1.03%), 15 Dec 2025 (+1.03%)
- **SPY:** 26 Jun 2026 (+1.05%), 10 Oct 2025 (+0.76%), 6 Nov 2026 (+0.74%), 30 Sep 2026 (+0.73%), 5 Aug 2026 (+0.73%)

**A growing premium for SPY and AAPL.** The token sits slightly above the official close, and for some assets this gap grows over time. Median signed error by quarter:

| Quarter | TSLA | NVDA | AAPL | MSTR | SPY |
|---|---|---|---|---|---|
| 2025 Q3 | +0.02% | −0.02% | +0.02% | +0.02% | −0.01% |
| 2025 Q4 | +0.02% | −0.03% | +0.05% | +0.18% | +0.03% |
| 2026 Q1 | −0.06% | −0.01% | +0.12% | +0.10% | −0.08% |
| 2026 Q2 | −0.03% | −0.04% | +0.20% | +0.06% | +0.31% |
| 2026 Q3 | −0.01% | +0.08% | +0.25% | +0.09% | +0.54% |
| 2026 Q4 | −0.05% | +0.13% | +0.30% | +0.02% | +0.53% |

This pattern fits dividends being added to the token while the official price falls back on each ex-dividend date: SPY and AAPL pay dividends and TSLA does not. **This is not confirmed.** It was not checked against dividend dates, and MSTR, which pays no common dividend, also shows a small positive gap. It does not affect the findings: m and g are ratios within one weekend, so a slow premium cancels out.

## 3. Open check (our M vs official open)

The token's price at 10:00 New York (M, 30 minutes **after** the 09:30 open) vs the official open price. These are expected to differ, because prices move in the first 30 minutes. **This is not a test of accuracy.**

| Asset | Days compared | Median absolute difference | 95th percentile | Average signed difference |
|---|---|---|---|---|
| TSLA | 349 | 0.81% | 2.67% | +0.01% |
| NVDA | 349 | 0.66% | 2.24% | −0.08% |
| AAPL | 349 | 0.52% | 1.63% | +0.19% |
| MSTR | 348 | 1.03% | 3.57% | +0.07% |
| SPY | 348 | 0.30% | 0.77% | +0.22% |
| **All (pooled)** | **1,743** | **0.58%** | **2.67%** | **+0.08%** |

Worst 5 days (signed difference):

- **TSLA:** 5 Nov 2026 (−7.04%), 9 Nov 2026 (+4.88%), 23 Jul 2026 (−3.96%), 17 Nov 2025 (+3.90%), 12 Sep 2025 (+3.88%)
- **NVDA:** 12 Nov 2026 (+8.26%), 13 Nov 2026 (−4.18%), 9 Feb 2026 (+3.75%), 25 Jun 2026 (−3.51%), 22 Jul 2025 (−3.43%)
- **AAPL:** 4 Nov 2026 (+3.10%), 2 Jul 2026 (+3.04%), 25 Jun 2026 (−2.62%), 24 Feb 2026 (+2.42%), 7 Apr 2026 (−2.42%)
- **MSTR:** 25 Jun 2026 (−8.12%), 6 Feb 2026 (+6.26%), 17 Apr 2026 (+5.92%), 14 Jan 2026 (+5.78%), 1 Jul 2026 (+5.58%)
- **SPY:** 9 Nov 2026 (+1.39%), 6 Nov 2026 (+1.22%), 12 Nov 2026 (+1.10%), 4 Nov 2026 (+1.06%), 20 Nov 2026 (+1.04%)

For each asset, the average signed difference is within 0.1 percentage points of its close-check average (for example SPY +0.22% in both), so the first 30 minutes add spread in both directions but no clear lean.

## 4. Robustness: Primary 2 drop-side seller shortfall

The Primary 2 drop-side measure (average of g − m; m ≤ −1% for stocks, m ≤ −0.5% for ETFs) for these 5 assets only, recomputed with the official close in place of F and the official open in place of M. W stays the token price at Sunday 20:00 UTC, since there is no official weekend price. Intervals use the same bootstrap as the frozen analysis (whole weekends, 5,000 resamples, seed 20261201).

Three versions:
- **Token F, M:** the frozen method.
- **Official close, open:** the official prices replace F and M everywhere, including in m, so the set of qualifying weekends can change.
- **Official, same weekends:** the official prices, applied to the same weekends as the token version. This separates the effect of different prices from the effect of a different sample.

| Group | Version | Shortfall | 95% interval | Asset-weekends | Weekends |
|---|---|---|---|---|---|
| 4 stocks (TSLA, NVDA, AAPL, MSTR) | Token F, M | **1.20%** | 0.16% to 2.14% | 22 | 14 |
| | Official close, open | **1.13%** | 0.26% to 1.99% | 22 | 13 |
| | Official, same weekends | 1.15% | 0.30% to 1.96% | 22 | 14 |
| SPY | Token F, M | 0.64% | 0.22% to 0.96% | 7 | 7 |
| | Official close, open | 0.11% | −0.40% to 0.43% | 3 | 3 |
| | Official, same weekends | 0.32% | −0.22% to 0.79% | 7 | 7 |
| All 5 (each with its own threshold) | Token F, M | 1.06% | 0.28% to 1.81% | 29 | 19 |
| | Official close, open | 1.01% | 0.24% to 1.78% | 25 | 15 |
| | Official, same weekends | 0.95% | 0.25% to 1.67% | 29 | 19 |

**Every row is below our minimum sample size** (fewer than 30 asset-weekends), so these are checks, not new findings.

- **Reconciliation:** the token version for the 4 stocks (22 stock-weekends, 1.1972%) matches `results/freeze/drop_side_per_stock.csv` exactly.
- **Stocks:** swapping in official prices barely moves the result (1.20% to 1.13%), and the interval still excludes 0. With official m, one stock-weekend joins the sample and one leaves.
- **SPY:** the result shrinks and its interval includes 0, but the samples are tiny (7 and 3 weekends). Part of the drop is probably the token premium in section 2: the official version mixes an official F with a token W, so SPY's premium (about +0.5% in 2026 Q3 and Q4) inflates m. This pushes 5 SPY weekends out of the m ≤ −0.5% sample and lowers g − m on the rest. This explanation was not tested further. SPY plays no part in the headline, which is stocks only.

## Limits

- Only 5 of the 16 assets have official data here. The 4 stocks supply 22 of the headline's 92 stock-weekends.
- The open check compares different times (09:30 vs 10:00), so it shows how much prices move in the first 30 minutes. It does not measure accuracy.
- In the robustness check, W is always a token price. "Official" versions therefore mix two sources, and any token premium enters m and g − m.
- The dividend explanation for the premium is a hypothesis and has not been checked.
- The token data ends on 1 Dec 2026 at 18:00 UTC, before that day's close, so the comparison stops at 30 Nov 2026.
