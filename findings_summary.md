# Findings summary: weekend prices of tokenized stocks

Frozen on 1 Dec 2026. Source data: CoinGecko hourly prices for 14 tokenized stocks (xStocks) and 2 ETFs, from July 2025 to November 2026. Full detail: `analysis_plan.md`, `results_v2_1.md` and `results/freeze/`.

## Headline

**Don't panic-sell on a Sunday.** Across 14 tokenized stocks (Jul 2025 to Nov 2026), after a weekend drop of 1% or more, Sunday sellers got on average **about 1.2% less** than the price 30 minutes after Monday's open.

| | Result |
|---|---|
| Average shortfall for a seller at Sunday 20:00 UTC, as % of the Friday close | **1.15%** |
| 95% interval | 0.49% to 1.76% |
| Sample | 92 stock-weekends from 29 weekends. All 14 stocks contribute. |
| Pre-registered? | Yes: Primary 2 in `analysis_plan.md`, committed before it was run. |

How solid it is:
- **Earlier and later periods agree.** Before 1 Aug 2026 the shortfall was 0.98% (0.12% to 1.76%; 66 stock-weekends from 23 weekends). From 1 Aug 2026 it was 1.59% (0.80% to 2.36%; 26 from 6 weekends). The difference, −0.61 points (−1.74 to +0.54), includes 0. However, the later period is below our own minimum sample size (fewer than 30 stock-weekends and fewer than 8 weekends), so it is a weak check.
- **Most stocks point the same way.** 12 of the 14 stocks show a positive average shortfall, and GOOGLx and METAx are slightly negative. Each stock has only 1 to 13 qualifying weekends, so no single stock's figure is reliable on its own.

## Supporting line

**Weekend moves in tokenized stocks typically fade by about half by early Monday.**

| | Result |
|---|---|
| Share of the weekend move still there 30 minutes after Monday's open (median) | **0.48** (0.16 to 0.78) |
| Same, measured by the regression slope | 0.48 (0.20 to 0.84) |
| Sample | 484 stock-weekends from 72 weekends, weekend moves of 0.5% or more in either direction |
| Pre-registered? | Yes: Primary 1 |

Both intervals exclude 0 and 1: part of the move typically held and part faded.

For the nine large, well-known stocks alone, the regression slope (0.91, 0.36 to 1.52) cannot rule out that the whole move held. So "about half" describes the 14 stocks as a group, not each stock. It does not apply to the ETFs.

## Exploratory line

*Exploratory: the stock group was chosen after seeing the data.*

After a weekend rally of 1% or more in the five most volatile stocks (MSTRx, CRCLx, MSFTx, AMDx and GMEx), a Sunday buyer paid on average **about 1.9% more** than the price 30 minutes after Monday's open.

- 95% interval: 0.89% to 2.82%.
- Sample: 98 stock-weekends from 54 weekends.
- For the other nine stocks there was no such overpay (−0.10%; −1.45% to 1.07%). For all 14 stocks together the interval includes 0 (1.00%; −0.05% to 1.92%).

## Weeknights

*Added 2 Dec 2026, pre-registered (`analysis_plan.md`, "Weeknight extension") and run once.* Full detail: `results_weeknights.md`. The analysis is frozen again.

**On weeknights, moves held; on weekends, they faded.** For all 14 stocks, from the close to midnight New York time and then to 30 minutes after the next open:

| Measure (all stocks) | Weeknight | Weekend | Weeknight minus weekend |
|---|---|---|---|
| Share of the move still there next morning (median) | **1.03** (0.85 to 1.18) | 0.48 | +0.54 (+0.20 to +0.90) |
| Same, by regression slope | 1.08 (0.97 to 1.20) | 0.48 | +0.60 (+0.23 to +0.91) |
| Buyer overpay after a rise of 1% or more | −0.23% (−0.72% to 0.25%) | 1.00% | −1.23 points (−2.32 to −0.05) |
| Seller shortfall after a drop of 1% or more | −0.30% (−0.71% to 0.12%) | 1.15% | −1.45 points (−2.22 to −0.67) |

- **Sample:** 1,528 stock-nights from 264 nights for the "share" measures. 387 stock-nights from 152 nights for overpay, and 425 from 136 for shortfall.
- **Pre-registered rules:** "Weeknight moves fade": **no** (both intervals include 1). "Nights differ from weekends": **yes on all 4 measures**.
- **ETFs:** no clear difference between nights and weekends.

**How we describe it:** the weekend warning is not "token prices are always unreliable". It is specifically about the times when the real market is fully closed. In the team's words: "when the real market is fully closed, moves have tended to overshoot." In the app, the fade appears as "partly faded" on the Weekend Finding page, as background, not as a live line (see Feature decisions). It applies to the 14 stocks as a group, not to the ETFs.

**Cause not tested.** The difference is *consistent with* tokens following the real stock's after-hours and overnight trading on weeknights, and having nothing to follow at weekends. The weeknight window (close to midnight) includes the after-hours session. We did not test the cause and do not claim it.

## Validation

*Added 2 Dec 2026. The findings above are unchanged.* Full detail: `validation.md`.

- **The reference price is validated.** We compared the token price at the official close hour with Nasdaq's official close for TSLA, NVDA, AAPL, MSTR and SPY over 1,746 asset-days. The median gap was **0.13%** and the 95th percentile was **0.54%**. Both are inside the pass rule set before the check (under 0.25% and under 1.0%) and far below the 1.2% headline effect.
- **The headline held with official prices on the 4 stocks we could check.** For TSLA, NVDA, AAPL and MSTR, the drop-side shortfall was 1.20% using token prices and 1.13% using the official close and open, and both intervals exclude 0. These 4 stocks make up 22 of the headline's 92 stock-weekends, which is below our minimum sample size. **This is a sanity check, not new proof.** The other 10 stocks have no official data here.
- **The headline wording stays the same.**

## App rules

*Added 2 Dec 2026, following the validation.*

- **Every % in the app is measured against the token's own Friday close.** The app never compares the token's price directly with the real share price.
- **Second clause (added 2 Dec 2026, with the liquidity warning):**
  - Weekend and weeknight figures are measured against the token's own last official close.
  - Live trading costs are Jupiter's price impact for each quote, shown as "Price impact, before fees". The quote against Jupiter's current price is a secondary line, labelled "vs Jupiter price". *(Changed 3 Dec 2026: the cost itself used to be measured against the current price, so it could be negative. Relabelled the same day from "cost to trade now", because price impact leaves out pool fees.)*
- **Why:** the token drifts above the official price over time for some assets (SPY by about +0.5% by late 2026, AAPL by about +0.3%), while TSLA stays flat. Reinvested dividends may explain this, but that has not been confirmed. A direct comparison would make this drift look like a weekend premium.
- **The Method page will say** that token prices may include reinvested dividends, so they can differ from the share price.

## Feature decisions

*Added 2 Dec 2026.*

- **"Cheapest place to buy" is dropped** (see `feasibility_cheapest.md`). Reasons:
  - It failed the rule set beforehand. The median best-vs-worst gap for a $1,000 buy was 0.18%, against a 0.3% bar.
  - The two bigger gaps (SPY 0.79%, AAPL 0.49%) are probably dividends reinvested into the xStocks token, not real savings.
  - Jupiter already routes buyers to the cheapest pool within a token, so the feature would mostly repeat what users already get.
- **The liquidity warning shows both the buy and the sell cost** for a trade, labelled **"estimated by Jupiter"**.
  - It uses Jupiter's free public quote API, which worked in the feasibility check.
  - **Status:** weekend pool volume is clearly lower than weekday volume for all 5 xStocks tokens checked (median weekend volume 23% to 36% of weekday; `liquidity_check.md`). Volume is not trading cost, so the quote check on a weekday and on Sunday 6 Dec 2026 will measure the cost directly.

- **Market-status indicator** (decided 2 Dec 2026). The app shows which state the market is in, each with its historical context line. The market-open and weeknight lines below are drafts that keep to the app rules (facts with ranges and sample sizes, and no "will", "overpriced" or "underpriced"):

  | Status | When (New York time) | Draft context line | Backed by |
  |---|---|---|---|
  | **Market open** | Trading days, 09:30 to 16:00 | "Tokens track the real shares (validated against official closes, median gap 0.13%)." | Validation: median gap 0.13% at the official close, **5 assets only**. Not analysed during the trading day. |
  | **Weeknight** | Close on Mon to Thu, to the next morning's open | "Past weeknight moves in tokenized stocks have typically held until the next morning's open." | Weeknight results for the 14 stocks: median share kept 1.03 (0.85 to 1.18), 264 nights. |
  | **Weekend** | Friday's close to Monday's open | Depends on the token's weekend move so far, measured against its own Friday close. See the live weekend lines below. | Primary 2 for the 14 stocks. |

  - **No context line:** for the ETFs (SPYx, QQQx), where neither fade result is established, and on weekday market holidays, which neither analysis covers. A long weekend counts as a weekend, as in the weekend analysis.

- **Live weekend lines** (decided 2 Dec 2026; stocks only). **Rule: every live sentence must be backed by a primary result.** The live weekend line uses Primary 2, which is already measured on moves of 1% or more.

  | Weekend move so far | Live line | Backed by |
  |---|---|---|
  | **Drop of 1% or more** | "After past weekend drops this big, Sunday sellers got on average about 1.2% less than the price 30 minutes after Monday's open." | Primary 2, all stocks: 1.15% (0.49% to 1.76%), 92 stock-weekends from 29 weekends. **Shown with** its range and sample size, as the existing app rule requires. |
  | **Rise of 1% or more** | "Past weekend rallies this big showed no clear pattern across stocks." | Primary 2, all stocks: buyer overpay 1.00% (−0.05% to 1.92%), 177 stock-weekends from 59 weekends. The interval includes 0. |
  | **Move under 1%** | "Small weekend move (under 1%)": a neutral label with no claim attached. | **Closed (2 Dec 2026).** It makes no claim, so it needs no backing. It replaces "Small weekend moves: mostly noise", which rested only on secondary results. |

  - **Measured from Sunday 20:00 UTC only.** A line shown at another weekend hour uses a result measured at Sunday 20:00 UTC.
  - **The fade figure ("about half remained", 0.48, 0.16 to 0.78) moves to the Weekend Finding page** as background. It is not a live line.
  - **Weekend Finding page, rally wording (decided 3 Dec 2026):** "Weekend rallies pointed the same way, with buyers paying more, but the evidence was not clear enough to claim." Backed by Primary 2, all stocks: buyer overpay 1.00% (−0.05% to 1.92%), 177 stock-weekends from 59 weekends. The estimate is positive (Sunday buyers paid more on average), but the interval includes 0, so no claim is made. The chart label stays "no clear pattern", and the live weekend line above is unchanged. The result is kept as pre-registered: it depends on one extreme but real weekend (NVDAx, 21 Nov 2026; `data_check_nov2026.md`), which stays in the data.
  - **Closed (2 Dec 2026): the "Market open" status line is kept, and it states its evidence:** "Tokens track the real shares (validated against official closes, median gap 0.13%)." The evidence is the validation (`validation.md`), not a primary result, and the line says so.

## What the app will and will not say

- It shows **facts with ranges and sample sizes**, and never says "will", "overpriced" or "underpriced".
- When it shows how often weekend moves held their direction, it shows that **next to how often Monday was simply up**. In this period, always guessing "up" was nearly as accurate as following the weekend move.
- It labels weekend moves under 1% **"Small weekend move (under 1%)"**, with no claim attached, and makes no prediction from them. *(Changed 2 Dec 2026 from "mostly noise", which was not backed by a primary result.)*
- It makes **no large-move statements for the ETFs** (SPYx and QQQx). They rarely moved 1% or more over a weekend.

## Limits, in plain English

- **These are token prices, not stock-market prices.** Every price is CoinGecko's price for the token, combined across all blockchains. "30 minutes after Monday's open" is the token's price at that time, not Nasdaq's official opening price.
- **Holidays:** when Monday was a US market holiday, the next trading day was used. This applies to 3 of the 92 drop weekends, which used Tuesday. When Friday was a holiday, Thursday's close was used.
- **One period:** July 2025 to November 2026, in which markets mostly rose. Results may differ in other conditions.
- **Small samples:** the headline rests on 29 weekends. Averages hide wide variation between individual weekends.
- **Sunday 20:00 UTC only.** Selling at other weekend times was not measured.
- **Fees, spreads and the price impact of the trade itself are not included.**
- **Excluded data:**
  - PFEx was excluded because of gaps in its data.
  - The first 14 days after each token's launch, and after any data gap longer than 7 days, were excluded.
  - Single-hour price spikes were treated as data errors.
- **Not investment advice.** This describes what happened in past data. It does not predict what any token will do.
