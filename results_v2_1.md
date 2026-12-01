# Weekend analysis v2.1: primary measures

Run on 1 Dec 2026. Script: `scripts/weekend_analysis_v2_1.py`. Numbers: `results/v2_1/primary.csv`.

The primary measures were written into `analysis_plan.md` ("v2.1 primary measures", commit `43c77e9`) and committed **before** this run, but **after** the v1 and v2 results were seen. The plan lists what was already known, including the exploratory check described in the last section of this file. Only these measures decide the app wording.

- **Sample:** the same 1,081 asset-weekends as v1 and v2. PFEx is excluded.
- **Intervals:** 95%, from a bootstrap that resamples whole weekends.
- **Prices:** M is the token's price 30 minutes after the official open, not the NASDAQ opening price.
- **Costs:** fees and the price impact of trading are ignored.

## Primary 1: fade (how much of the weekend move remained at Monday's open)

The sample is asset-weekends with a weekend move of 0.5% or more, in either direction. On the share-kept scale, 1 means the whole move held and 0 means none of it did.

| Group | Asset-weekends / weekends | Median g/m | Excludes 0? | Excludes 1? | Slope b | Excludes 0? | Excludes 1? |
|---|---|---|---|---|---|---|---|
| **All stocks** | 484 / 72 | **0.48** (0.16 to 0.78) | Yes | Yes | **0.48** (0.20 to 0.84) | Yes | Yes |
| Five volatile stocks | 189 / 69 | 0.33 (0.10 to 0.73) | Yes | Yes | 0.32 (0.11 to 0.56) | Yes | Yes |
| Other stocks | 295 / 68 | 0.52 (0.15 to 0.87) | Yes | Yes | 0.91 (0.36 to 1.52) | Yes | **No** |
| ETFs | 47 / 33 | 0.76 (0.22 to 1.01) | Yes | **No** | 0.77 (0.34 to 1.46) | Yes | **No** |

The five volatile stocks are MSTRx, CRCLx, MSFTx, AMDx and GMEx. The other stocks are NVDAx, TSLAx, COINx, AAPLx, AMZNx, GOOGLx, HOODx, METAx and MCDx.

What this shows:
- **All stocks:** both measures say part of the move held and part faded, with **about half remaining**.
- **The five volatile stocks** faded the most: about a third of the move remained.
- **Other stocks:**
  - The two measures disagree. The median says about half remained, but the slope (0.91) cannot rule out that the whole move held.
  - The slope gives more weight to the biggest moves, so in these large, well-known stocks the big moves may have held better than the typical move. On this data, **"about half" is not established for them.**
- **ETFs:** the full move holding cannot be ruled out. Together with v2, which found that ETFs rarely move much, this means no fade statement for ETFs.

## Primary 2: weekend overpay

The figures are % of the Friday close. A positive number means the weekend trader was worse off than if they had traded at the Monday price M.

**Buying on a weekend rally.** This is the average of (m − g): how much more a buyer at Sunday 20:00 UTC paid than the Monday price, after weekend rises of 1% or more (0.5% or more for ETFs).

| Group | Asset-weekends / weekends | Average overpay | 95% interval | Excludes 0? |
|---|---|---:|---|---|
| **All stocks** | 177 / 59 | **1.00%** | −0.05% to 1.92% | **No** |
| Five volatile stocks | 98 / 54 | **1.88%** | 0.89% to 2.82% | Yes |
| Other stocks | 79 / 36 | −0.10% | −1.45% to 1.07% | No |
| ETFs | 33 / 22 | 0.02% | −0.51% to 0.46% | No |

**Selling on a weekend drop.** This is the average of (g − m): how far below the Monday price a seller at Sunday 20:00 UTC sold, after weekend falls of 1% or more (0.5% or more for ETFs).

| Group | Asset-weekends / weekends | Average shortfall | 95% interval | Excludes 0? |
|---|---|---:|---|---|
| **All stocks** | 92 / 29 | **1.15%** | 0.49% to 1.76% | Yes |
| Five volatile stocks | 41 / 25 | 1.46% | 0.45% to 2.37% | Yes |
| Other stocks | 51 / 19 | 0.91% | 0.16% to 1.57% | Yes |
| ETFs (too small) | 14 / 12 | 0.52% | 0.08% to 0.93% | Yes, but the sample is too small |

What this shows:
- **Weekend rallies:**
  - **Only the five volatile stocks show a clear overpay:** about 1.9% of the Friday price on average.
  - For the other stocks there is no overpay at all (−0.10%), and for all stocks together the interval just reaches below 0.
  - So "rally buyers overpay" is supported for the volatile five, not for tokenized stocks in general.
- **Weekend drops:**
  - Sunday sellers got less than the Monday price **in every stock group**: about 1.2% on average for all stocks.
  - This rests on fewer weekends (29 for all stocks, 19 for the other stocks) than the rally side.
- **The two sides are not symmetrical.** On average, drops faded clearly in every stock group, while rallies faded clearly only in the volatile five.

## Secondary results (unchanged from v2)

The secondary results stay as they were in v2, except that **the slope b inside size buckets has been dropped** and the median g/m is used there instead. The table is in `results/v2_1/secondary_buckets.csv`. As agreed, the app shows the hit rate next to the "always up" rate, and makes no large-move statements for ETFs.

| Move size (all assets) | Asset-weekends / weekends | Hit rate | Always up | Median g/m |
|---|---|---|---|---|
| Under 0.5% | 550 / 72 | 56.0% (51.5 to 60.7) | 54.5% (47.5 to 61.8) | n/a |
| 0.5% to 1% | 251 / 69 | 57.8% (50.4 to 65.0) | 61.4% (53.2 to 68.8) | 0.32 (0.01 to 0.82) |
| 1% to 2% | 152 / 53 | 69.1% (58.6 to 79.7) | 55.9% (43.6 to 67.5) | 0.68 (0.24 to 1.02) |
| 2% or more | 128 / 53 | 67.2% (55.2 to 77.5) | 58.6% (44.5 to 71.4) | 0.43 (0.10 to 0.83) |

## Exploratory (not a primary measure)

Before the v2.1 plan was written, one extra check was run on up weekends of 1% or more, covering all assets including ETFs: how often M was below the Sunday price W. It came out at 64.2%. The stock-only figures below were calculated afterwards, while checking the v2.1 averages.

| Group | Share of rallies where M was below W |
|---|---:|
| All stocks | 64% |
| Five volatile stocks | 71% |
| Other stocks | 56% |

These are point estimates only, from outside the plan. They do not decide the app wording.
