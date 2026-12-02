# Liquidity warning: checks

## 1. Weekend vs weekday pool volume

### Rule (written on 2 Dec 2026, before the check was run)

**The liquidity warning is worth building only if weekend volume is clearly lower for most of the tokens.** "Clearly lower" means the median weekend hourly volume is below 60% of the median weekday hourly volume.

**Adaptation (data limit):** the decision asked for "most of the 10 tokens" from the feasibility check. `data/clean/pool_hourly.csv` only holds the biggest xStocks pool for each token. The 5 Backpack Securities tokens have no pool history there, and fetching it would need API calls. So the rule is applied to the **5 xStocks tokens (TSLAx, NVDAx, AAPLx, MSTRx and SPYx)**, and **"most" means at least 3 of the 5**. The Backpack tokens are covered by the quote check (section 2).

Definitions:
- **Pool:** the one pool per token in `pool_hourly.csv` (its biggest Solana pool on 1 Dec 2026).
- **Window:** from 14 days after the pool's first candle to the last full hour in the data (1 Dec 2026, 18:00 UTC).
- **Missing hours** inside the window count as **0 volume**. As `data_quality.md` notes, a pool hour with no trades has no candle.
- **Weekend hours:** Saturday and Sunday, by New York date.
- **Weekday hours:** Monday to Friday by New York date, all 24 hours, excluding US market holidays.
- Spike candles keep their volume, because the spike rule is about price, not volume.
- **Ratio** = median weekend hourly volume / median weekday hourly volume. A token counts as "clearly lower" if the ratio is under 0.60. If the weekday median is 0, the ratio is undefined: that token does not count as clearly lower, and it is flagged.
- **Shown for context only, not part of the rule:** the share of hours with 0 volume, and mean hourly volume.

### Result: PASS (5 of 5 clearly lower; at least 3 needed)

Run on 2 Dec 2026 with `scripts/volume_check.py`. Hourly volume in USD. Weekday hours include nights.

| Token | Window from | Weekend hours / weekday hours | Median weekend | Median weekday | **Ratio** | Clearly lower? | Hours with 0 volume (weekend / weekday) |
|---|---|---|---:|---:|---:|---|---|
| TSLAx | 25 Feb 2026 | 1,920 / 4,640 | $5,072 | $21,519 | **0.24** | Yes | 1.7% / 0.2% |
| NVDAx | 15 May 2026 | 1,393 / 3,306 | $10,830 | $46,151 | **0.23** | Yes | 1.7% / 0.1% |
| AAPLx | 11 Jul 2025 | 3,505 / 8,404 | $121 | $475 | **0.26** | Yes | 16.7% / 8.2% |
| MSTRx | 15 May 2026 | 1,393 / 3,306 | $2,630 | $8,076 | **0.33** | Yes | 3.8% / 1.5% |
| SPYx | 25 Feb 2026 | 1,920 / 4,640 | $3,593 | $9,956 | **0.36** | Yes | 11.5% / 4.5% |

Means show the same pattern (weekend 27% to 64% of weekday). For every token, weekend hours also go without a trade more often than weekday hours.

**What this does and doesn't show:**
- Weekend trading activity in these pools is clearly lower, at roughly a quarter to a third of weekday levels.
- **Volume is not depth.** Lower volume does not prove that a $1,000 trade costs more on a weekend, because the pool's reserves can stay the same while fewer people trade. The quote check (section 2) measures the cost directly.
- This covers only the 5 xStocks tokens, each with one pool. AAPLx's pool is small (median $475 an hour on weekdays).

## 2. Quote check (to be run manually)

`scripts/quote_check.py` gets Jupiter quotes for buying $1,000 of each of the 10 tokens (5 xStocks and 5 Backpack Securities) with USDC, and for selling the tokens bought back into USDC. Each run is appended to `data/quotes.csv` (not committed). It is to be run on a weekday and on Sunday 6 Dec 2026. No decision rule has been set for it yet.
