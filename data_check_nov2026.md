# Data check: the NVDAx weekend of 21 Nov 2026, and every move over 15%

Checked 3 Dec 2026. **Investigation only.** No data, results, findings or site text were changed.
Prices are shown only as percentages. No official prices appear here: the official NVDA file in `data/validation/`
was read locally and only percentage changes from it are reported. Pool trading volumes are in US dollars; they are
volumes, not prices.

## Answer first

- **NVDAx, 21 Nov 2026 (+32.67% by Monday) is a real price move.** NVDA itself closed down 14.0% on Friday 20 Nov
  and opened 33.1% above that close on Monday 23 Nov, the day after the board reinstated Jensen Huang as CEO.
  The token tracked the official close within 0.4% on every day checked, and the Solana pool, built from separate
  on-chain trades, shows the same path. No split or other corporate action. Nothing to exclude.
- **Seven asset-weekends or asset-nights have a move over 15%.** Four are real (earnings or news). Three are not:
  - **AMDx night of 4 Feb 2026: data error (stale price feed).** In the published weeknight results.
  - **AMDx weekend of 9 May 2026: token-specific thin-market event.** The weekend price was set by a few dollars of
    trades in a two-day-old pool. In the published weekend results.
  - **MSFTx night of 19 Feb 2026: data error (spike),** already excluded by the pre-registered spike rule.
- **Impact:** removing the data error changes no published figure. Removing the thin-market weekend as well moves the
  buyer figure from 1.00% to 0.90% (range still crosses zero) and the weekend slope from 0.48 to 0.55. The seller
  headline (1.15%) does not change in any scenario.
- **Two things to decide** (not acted on): (1) the buyer figure's "no clear pattern" rests on one real weekend:
  without NVDAx 21 Nov its range would no longer cross zero; (2) AMDx, GMEx and MSFTx had long stale-price stretches,
  which can create false moves smaller than 15% that this scan does not catch.

## 1. NVDAx, weekend of 21 Nov 2026

From `results/weekend_panel.csv` (included, test set, not a long weekend, not an early close):

| Price | Time (UTC) | Token vs F |
|---|---|---:|
| F, Friday close hour | Fri 20 Nov 21:00 (16:00 New York) | 0.00% |
| W, Sunday 20:00 UTC | Sun 22 Nov 20:00 | +5.62% |
| M, Monday 10:00 New York | Mon 23 Nov 15:00 | +32.67% |

**m = +5.62%, g = +32.67%.**

Hourly token prices, Thu 19 to Wed 25 Nov 2026, from `data/clean/token_hourly.csv` (every third hour, plus every
hour around F and M), as % of the token's F. Pool = the open of the hourly candle for NVDAx's main Solana pool
(NVDAx/USDC, the pool chosen at selection), as % of its own open at F. **None of the 168 hours in this window is
flagged as a spike or as burn-in**, and there are no missing hours.

| UTC | New York | Token vs F | Pool vs F | Spike | Burn-in | Note |
|---|---|---:|---:|---|---|---|
| Thu 19 Nov 00:00 | Wed 19:00 | +20.76% | +21.06% | no | no |  |
| Thu 19 Nov 03:00 | Wed 22:00 | +20.44% | +21.06% | no | no |  |
| Thu 19 Nov 06:00 | Thu 01:00 | +20.90% | +21.04% | no | no |  |
| Thu 19 Nov 09:00 | Thu 04:00 | +21.73% | +22.49% | no | no |  |
| Thu 19 Nov 12:00 | Thu 07:00 | +22.58% | +22.85% | no | no |  |
| Thu 19 Nov 15:00 | Thu 10:00 | +23.28% | +23.28% | no | no |  |
| Thu 19 Nov 18:00 | Thu 13:00 | +18.63% | +19.04% | no | no |  |
| Thu 19 Nov 21:00 | Thu 16:00 | +16.04% | +16.41% | no | no |  |
| Fri 20 Nov 00:00 | Thu 19:00 | +15.91% | +15.97% | no | no |  |
| Fri 20 Nov 03:00 | Thu 22:00 | +14.41% | +14.66% | no | no |  |
| Fri 20 Nov 06:00 | Fri 01:00 | +13.80% | +14.54% | no | no |  |
| Fri 20 Nov 09:00 | Fri 04:00 | +14.56% | +15.59% | no | no |  |
| Fri 20 Nov 12:00 | Fri 07:00 | +13.51% | +14.02% | no | no |  |
| Fri 20 Nov 15:00 | Fri 10:00 | +12.35% | +12.88% | no | no |  |
| Fri 20 Nov 16:00 | Fri 11:00 | +8.91% | +9.50% | no | no |  |
| Fri 20 Nov 17:00 | Fri 12:00 | +8.25% | +8.74% | no | no |  |
| Fri 20 Nov 18:00 | Fri 13:00 | +7.80% | +8.04% | no | no |  |
| Fri 20 Nov 19:00 | Fri 14:00 | +8.19% | +8.79% | no | no |  |
| Fri 20 Nov 20:00 | Fri 15:00 | +2.47% | +2.56% | no | no |  |
| Fri 20 Nov 21:00 | Fri 16:00 | +0.00% | +0.00% | no | no | **F** (official close hour) |
| Fri 20 Nov 22:00 | Fri 17:00 | +2.57% | +2.55% | no | no |  |
| Sat 21 Nov 00:00 | Fri 19:00 | +2.86% | +3.59% | no | no |  |
| Sat 21 Nov 03:00 | Fri 22:00 | +3.69% | +4.46% | no | no |  |
| Sat 21 Nov 06:00 | Sat 01:00 | +1.91% | +2.04% | no | no |  |
| Sat 21 Nov 09:00 | Sat 04:00 | +2.03% | +2.20% | no | no |  |
| Sat 21 Nov 12:00 | Sat 07:00 | +2.20% | +2.65% | no | no |  |
| Sat 21 Nov 15:00 | Sat 10:00 | +3.38% | +3.67% | no | no |  |
| Sat 21 Nov 18:00 | Sat 13:00 | +3.75% | +3.86% | no | no |  |
| Sat 21 Nov 21:00 | Sat 16:00 | +4.10% | +4.70% | no | no |  |
| Sun 22 Nov 00:00 | Sat 19:00 | +3.96% | +3.74% | no | no |  |
| Sun 22 Nov 03:00 | Sat 22:00 | +3.10% | +3.65% | no | no |  |
| Sun 22 Nov 06:00 | Sun 01:00 | +3.17% | +3.69% | no | no |  |
| Sun 22 Nov 09:00 | Sun 04:00 | +5.13% | +5.65% | no | no |  |
| Sun 22 Nov 12:00 | Sun 07:00 | +5.64% | +6.14% | no | no |  |
| Sun 22 Nov 15:00 | Sun 10:00 | +5.68% | +5.88% | no | no |  |
| Sun 22 Nov 18:00 | Sun 13:00 | +5.86% | +6.30% | no | no |  |
| Sun 22 Nov 20:00 | Sun 15:00 | +5.62% | +5.87% | no | no | **W** (Sunday 20:00 UTC) |
| Sun 22 Nov 21:00 | Sun 16:00 | +5.79% | +6.35% | no | no |  |
| Mon 23 Nov 00:00 | Sun 19:00 | +7.41% | +8.01% | no | no |  |
| Mon 23 Nov 03:00 | Sun 22:00 | +4.97% | +5.35% | no | no |  |
| Mon 23 Nov 06:00 | Mon 01:00 | +7.20% | +8.01% | no | no |  |
| Mon 23 Nov 09:00 | Mon 04:00 | +7.65% | +7.92% | no | no |  |
| Mon 23 Nov 12:00 | Mon 07:00 | +8.50% | +9.17% | no | no |  |
| Mon 23 Nov 13:00 | Mon 08:00 | +7.26% | +7.69% | no | no |  |
| Mon 23 Nov 14:00 | Mon 09:00 | +22.47% | +27.10% | no | no |  |
| Mon 23 Nov 15:00 | Mon 10:00 | +32.67% | +34.18% | no | no | **M** (10:00 New York) |
| Mon 23 Nov 16:00 | Mon 11:00 | +33.68% | +33.79% | no | no |  |
| Mon 23 Nov 18:00 | Mon 13:00 | +30.34% | +31.48% | no | no |  |
| Mon 23 Nov 21:00 | Mon 16:00 | +31.17% | +31.91% | no | no |  |
| Tue 24 Nov 00:00 | Mon 19:00 | +31.05% | +31.76% | no | no |  |
| Tue 24 Nov 03:00 | Mon 22:00 | +30.12% | +30.89% | no | no |  |
| Tue 24 Nov 06:00 | Tue 01:00 | +29.83% | +30.81% | no | no |  |
| Tue 24 Nov 09:00 | Tue 04:00 | +27.98% | +28.30% | no | no |  |
| Tue 24 Nov 12:00 | Tue 07:00 | +25.07% | +25.35% | no | no |  |
| Tue 24 Nov 15:00 | Tue 10:00 | +23.53% | +24.42% | no | no |  |
| Tue 24 Nov 18:00 | Tue 13:00 | +21.84% | +22.42% | no | no |  |
| Tue 24 Nov 21:00 | Tue 16:00 | +23.00% | +23.42% | no | no |  |
| Wed 25 Nov 00:00 | Tue 19:00 | +21.14% | +21.93% | no | no |  |
| Wed 25 Nov 03:00 | Tue 22:00 | +19.83% | +20.36% | no | no |  |
| Wed 25 Nov 06:00 | Wed 01:00 | +20.24% | +20.73% | no | no |  |
| Wed 25 Nov 09:00 | Wed 04:00 | +18.82% | +19.35% | no | no |  |
| Wed 25 Nov 12:00 | Wed 07:00 | +17.05% | +17.60% | no | no |  |
| Wed 25 Nov 15:00 | Wed 10:00 | +14.53% | +15.87% | no | no |  |
| Wed 25 Nov 18:00 | Wed 13:00 | +15.74% | +16.83% | no | no |  |
| Wed 25 Nov 21:00 | Wed 16:00 | +18.50% | +18.89% | no | no |  |

What the path shows: a steady slide from Thursday morning into Friday's close, a modest weekend drift (+5.6%), and a
jump at Monday's open (+7.3% at 08:00 New York to +32.7% at 10:00), then a partial fade over Tuesday and Wednesday.
F is the lowest hour of the window, but it is not a one-hour spike: the hour before is +2.5% and the hour after
+2.6%, far inside the 15% spike rule, and the official close confirms it (below).

## 2. Independent sources

**Solana pool (on-chain trades, independent of CoinGecko's blended price).** Same weekend, from the pool's own hourly
candles: m = +5.87%, g = +34.18% (candle opens; +3.71% and +30.46% using candle closes). Token and pool stayed within
about 0.5% of each other all weekend, except the 09:00 New York candle on Monday (−3.3%), when the price moved about
20% inside the hour. Pool volume: about $7K–$26K an hour on Saturday evening, $2.4M in the 08:00 New York hour on
Monday and $11.3M in the 09:00 hour. Real money traded at these prices.

**Official NVDA (from `data/validation/NVDA.csv`, read locally, percentages only).**

| Day | Open vs previous close | Close vs previous close |
|---|---:|---:|
| Thu 19 Nov | +1.30% | −3.30% |
| Fri 20 Nov | −1.69% | **−14.01%** |
| Mon 23 Nov | **+33.06%** | +31.48% |
| Tue 24 Nov | −3.60% | −5.86% |
| Wed 25 Nov | −7.29% | −3.91% |

Token at the official close hour vs the official close, same days: Thu +0.15%, Fri +0.37%, Mon +0.13%, Tue −0.26%,
Wed 0.00% (16–30 Nov: all within 0.4%). Official volume, as a multiple of the Oct to mid-Nov median: Fri 20 Nov
5.3×, Mon 23 Nov 6.6×. The 23 Nov gap is the largest open gap in the file (Dec 2021 to Dec 2026).

**Corporate action.** No split. The two moves (−14.0%, +33.1%) are not split ratios (a split shows up as, say,
−50% or −90%), and no 2026 NVIDIA split was announced; the last was 10-for-1 in June 2024. (The official file is
split-adjusted, since even the 2024 split does not appear in it as a jump, so the file alone cannot rule a split out.) The news: Nvidia fell 14%
on 20 Nov, its seventh straight weekly decline, after Jensen Huang's resignation as CEO earlier in the month, and
jumped about 31.5% on 23 Nov after the board reinstated him (sources below).

## 3. Verdict on NVDAx, 21 Nov 2026

**A real price move, not a token-specific event and not a data error.** The official stock made the same move
(−14.0% Friday, +33.1% at Monday's open); the token matched the official close within 0.4% on Friday and Monday; an
independent on-chain pool shows the same path with heavy volume; there is a clear news cause; and there was no
corporate action. The token's g (+32.67%) is close to the official open gap (+33.06%). It stays in the data.

## 4. Every asset-weekend and asset-night with m or g over 15% in size

Scanned: all 1,275 asset-weekends in `results/weekend_panel.csv` and all 4,760 asset-nights in
`results/weeknights/night_panel.csv`, included or not. Seven rows qualify.

| Case | m | g | In published results? | Quick check | Verdict |
|---|---:|---:|---|---|---|
| NVDAx weekend 21 Nov 2026 | +5.62% | +32.67% | Yes (weekends) | Sections 1–3 | **Real** (CEO reinstated) |
| AMDx weekend 9 May 2026 | +20.01% | +2.38% | Yes (weekends) | See below | **Token-specific** (thin new pool) |
| COINx night 31 Jul 2025 | −8.81% | −16.16% | Yes (nights) | Token falls after the close and keeps falling into 10:00; level held (−16% to −17% one and three days later). No pool data then. Coinbase reported Q2 earnings after the close and fell about 14–16% next day | **Real** (earnings) |
| AMDx night 4 Feb 2026 | −15.83% | −16.46% | Yes (nights) | See below | **Data error** (stale price) |
| MSFTx night 19 Feb 2026 | −27.10% | −27.39% | No: F spike | F is a one-hour spike: every other hour that day is about 27% lower. Already excluded by the pre-registered spike rule | **Data error, already excluded** |
| CRCLx night 24 Feb 2026 | +2.05% | +20.04% | Yes (nights) | Token and pool agree within 0.6% from F to M, with volume rising into the open; level held (+44% a day later). Circle reported Q4 earnings before the open on 25 Feb: about +20% early in the session, closed +35% | **Real** (earnings) |
| AMDx night 5 May 2026 | +15.82% | +19.00% | Yes (nights) | Token jumps after the close (+4% in the first hour, +14% by 19:00 New York), held +15% a day later. No pool data then. AMD reported Q1 earnings after the close on 5 May and closed +18.6% on 6 May | **Real** (earnings) |

Checks used for each: token price at the key hours (F, W, M and the hours around them) as % of F; spike and burn-in
flags within six hours of each; the Solana pool at the same hours where pool data exists; whether the level held one
and three days later (real moves persist, glitches snap back); official prices where the stock is in
`data/validation/` (NVDA only of these); and news for the event.

**AMDx night of 4 Feb 2026: data error.** In early February, AMDx's CoinGecko price moved in steps, not as a market:
less than 0.1% of movement in total over about 30 hours, straight through a full trading day on 4 Feb, then one
−15.8% step at 19:00 New York (after the close), then nearly flat again for two days (one further step of −0.7%). Real AMD fell 17% during the 4 Feb session
(after earnings on 3 Feb), so the real drop happened before F. F is a stale pre-drop price, and the overnight "move"
is only the moment the feed caught up. No pool data exists for AMDx before 7 May 2026, so CoinGecko's figure could
not be checked against trades.

**AMDx weekend of 9 May 2026: token-specific, not a usable market price.** AMDx's Solana pool was created on 7 May
2026, two days earlier. Over 8–11 May it printed only 24 hourly candles (hours without trades have none), about
$1,100 traded in total, with no hour above $300. The token's price stepped up on those trades to +20% over the
weekend, held at +19.95% to +20.01% for about ten hours with almost no trades, and fell back to about +2% overnight before
Monday's open. One hour on Saturday was flagged by the spike rule; W was not. W is a real trade price, but not one
anyone could have sold into at meaningful size.

## 5. What the problem cases feed, and the numbers without them

Which published numbers each case feeds:

| Case | Seller headline | Buyer figure | v2.1 slope and median | Weeknight figures and night − weekend | Scatter | Stock pages |
|---|---|---|---|---|---|---|
| AMDx night 4 Feb (data error) | No (night) | No (night) | No | Yes (in the |m| ≥ 0.5% sample) | No (weekends only) | No (weekends only) |
| AMDx weekend 9 May (thin market) | No (a rally) | Yes (m ≥ 1%) | Yes | Night − weekend: yes (weekend side) | Yes (one dot, drawn at the +10% edge) | No (outside AMDx's last 20 weekends) |
| MSFTx night 19 Feb (spike) | No | No | No | No (already excluded) | No | No |
| NVDAx weekend 21 Nov (real) | No (a rally) | Yes | Yes | Night − weekend: yes | Yes (one dot, drawn at the +10% edge) | Yes (NVDAx past weekends) |

Not affected by any case: the seller headline's split by period and the official-price sanity check (both use drops
only), the validation figures and the weekend volume chart.

Recomputed with the pre-registered functions, the same bootstrap (whole weekends or weeks, 5,000 resamples, seed
20261201) and the same thresholds, on the committed panels with the named rows left out
(`scripts/data_check_nov2026.py`, which prints only and first checks that the current scenario reproduces the
published numbers exactly). All stocks. Each cell: estimate (95% range; rows/weekends or nights).

| Published figure | Current | A: without the data error (AMDx 4 Feb night) | B: A, and without the thin-market weekend (AMDx 9 May) | Influence only: without NVDAx 21 Nov (real; not proposed) |
|---|---|---|---|---|
| Seller headline (m ≤ −1%) | 1.15% (0.49% to 1.76%; 92/29) | 1.15% (0.49% to 1.76%; 92/29) | 1.15% (0.49% to 1.76%; 92/29) | 1.15% (0.49% to 1.76%; 92/29) |
| Buyer figure (m ≥ 1%) | 1.00% (−0.05% to 1.92%; 177/59) | 1.00% (−0.05% to 1.92%; 177/59) | 0.90% (−0.11% to 1.79%; 176/59) | 1.16% (0.37% to 1.93%; 176/59) |
| Weekend median share kept | 0.48 (0.16 to 0.78; 484/72) | 0.48 (0.16 to 0.78; 484/72) | 0.49 (0.17 to 0.78; 483/72) | 0.48 (0.15 to 0.77; 483/72) |
| Weekend slope b | 0.48 (0.20 to 0.84; 484/72) | 0.48 (0.20 to 0.84; 484/72) | 0.55 (0.23 to 0.90; 483/72) | 0.42 (0.20 to 0.68; 483/72) |
| Weeknight median share kept | 1.03 (0.85 to 1.18; 1528/264) | 1.03 (0.85 to 1.18; 1527/264) | 1.03 (0.85 to 1.18; 1527/264) | 1.03 (0.85 to 1.18; 1528/264) |
| Weeknight slope b | 1.08 (0.97 to 1.20; 1528/264) | 1.08 (0.97 to 1.21; 1527/264) | 1.08 (0.97 to 1.21; 1527/264) | 1.08 (0.97 to 1.20; 1528/264) |
| Night − weekend, median share kept | +0.54 (0.20 to 0.90) | +0.54 (0.20 to 0.90) | +0.54 (0.20 to 0.90) | +0.55 (0.21 to 0.90) |
| Scatter | 937 dots, 484 in the fit | 937, 484 | 936, 483 | 936, 483 |

Reading the table:

- **The data error does not move any published figure** at the precision shown (one interval edge moves by 0.01).
- **The thin-market weekend** lowers the buyer figure a little and raises the slope from 0.48 to 0.55. Every
  published statement still holds: the buyer range still crosses zero, and the slope range still excludes both 0 and 1.
- **NVDAx 21 Nov is real and stays in,** but it carries a lot of weight. Without it, the buyer figure's range would
  no longer cross zero (0.37% to 1.93%), so the site's "weekend rallies showed no clear pattern" rests on this one
  weekend. Removing a verified real move would be cherry-picking; this column is shown only to make the fragility
  visible.
- **The seller headline is untouched in every scenario.**

## 6. Found along the way: stale-price stretches

The AMDx February error is not a one-off. Share of regular-session hours (10:00–15:00 New York, weekdays, outside
burn-in) in which the token's price moved less than 0.02% in the hour:

| Token | 2025 Q3 | 2025 Q4 | 2026 Q1 | 2026 Q2 | 2026 Q3 | 2026 Q4 |
|---|---:|---:|---:|---:|---:|---:|
| AMDx | | | **68%** | 20% | 6% | 2% |
| GMEx | | **50%** | **60%** | **58%** | 25% | 3% |
| MSFTx | | **35%** | 11% | 5% | 4% | 3% |
| PFEx (already excluded) | | 29% | 66% | 71% | 74% | 32% |
| Other 13 tokens (range) | 3–12% | 1–11% | 1–8% | 1–9% | 1–13% | 2–7% |

In those stretches CoinGecko's price updated in steps rather than following the stock, which can create false moves
smaller than 15% that this scan does not catch. Included rows inside the stretches marked in bold: 43 of 937
stock-weekends (24 of the 484 in the fade sample, 13 of 177 rallies, **6 of the 92 drops behind the seller
headline**) and 192 of 3,573 stock-nights. Not recomputed: a staleness rule chosen after seeing the data would be
post hoc, so it needs a decision and a written rule first.

## Open decisions

1. The AMDx 4 Feb night: exclude as a data error? (No published figure changes.)
2. The AMDx 9 May weekend: exclude as a thin-market price? (Buyer figure 1.00% → 0.90%, slope 0.48 → 0.55; no
   published statement changes.)
3. The buyer figure's wording, given that its "no clear pattern" depends on one real weekend.
4. Whether to write a stale-price rule (and run it as a sensitivity check) for AMDx, GMEx and MSFTx.

## How to reproduce

- `scripts/data_check_nov2026.py`: the section 5 recomputation. Prints only; writes no files.
- Sections 1, 2, 4 and 6 come from `data/clean/token_hourly.csv`, `data/clean/pool_hourly.csv`, the two committed
  panels and, for NVDA only, `data/validation/NVDA.csv` read locally (percentages only, never exported).

## Sources (news and corporate actions)

- NVDA, 20–24 Nov 2026: [Al Jazeera](https://www.aljazeera.com/economy/2026/11/24/nvidia-stock-cools-after-huangs-return-driven-surge),
  [Admiral Markets](https://admiralmarkets.com/analytics/traders-blog/why-is-nvidia-stock-down-november-2026),
  [Gotrade](https://www.heygotrade.com/en/news/nvidia-nvda-stock-news-november-25-2026/),
  [Motley Fool](https://www.fool.com/investing/2026/11/27/nvidia-stock-has-swung-5-or-more-in-a-single-day-5-times-in-november-here-s-how-big-a-position-i-think-makes-sense/)
- NVIDIA split history and 2026: [tradermarkus.com](https://tradermarkus.com/nvidia-stock-split/),
  [MarketsHQ](https://marketshq.net/en/analysis/stock-markets/nvidia-stock-split-history-and-next-split),
  [Motley Fool](https://www.fool.com/investing/2026/08/11/will-nvidia-split-its-stock-again-in-2026/)
- AMD, 4 Feb 2026: [CNBC](https://www.cnbc.com/2026/02/04/amd-stock-earnings-forecast-chips.html),
  [Yahoo Finance](https://finance.yahoo.com/news/stock-market-today-feb-4-230351262.html)
- AMD, 6 May 2026: [Motley Fool](https://www.fool.com/coverage/stock-market-today/2026/05/06/stock-market-today-may-6-amd-surges-after-q1-beat-and-strong-q2-data-center-outlook/),
  [TrendSpider](https://trendspider.com/blog/amd-stock-surges-21-to-all-time-highs-on-blowout-q1-earnings-beat/)
- Coinbase, 1 Aug 2025: [The Block](https://www.theblock.co/news/markets/2025-08-01-bernstein-says-q2-is-the-quarter-that-doesnt-matter-for-coinbase-as-stock-tumbles-15-per-cent-post-earnings-365255),
  [Yahoo Finance](https://finance.yahoo.com/news/coinbase-nails-wall-street-forecasts-231216905.html)
- Circle, 25 Feb 2026: [Schaeffer's](https://www.schaeffersresearch.com/content/news/2026/02/25/circle-stock-rallies-on-earnings-beat-stablecoin-demand),
  [CoinDesk](https://www.coindesk.com/markets/2026/02/26/circle-s-post-earnings-surge-nears-50-as-short-squeeze-not-strong-financials-fuels-rally)
