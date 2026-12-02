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
  - Live trading costs, shown as "cost to trade now", are measured against the token's current price, and are labelled that way.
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

## What the app will and will not say

- It shows **facts with ranges and sample sizes**, and never says "will", "overpriced" or "underpriced".
- When it shows how often weekend moves held their direction, it shows that **next to how often Monday was simply up**. In this period, always guessing "up" was nearly as accurate as following the weekend move.
- It calls weekend moves under 1% **mostly noise** and makes no prediction from them.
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
