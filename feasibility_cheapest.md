# Feasibility: "cheapest place to buy right now"

*Price source: the effective prices are Jupiter quotes, for both the xStocks and the Backpack Securities versions of each token; token, pool and liquidity data are from the CoinGecko API.*

Checked on 2 Dec 2026, from 10:20 to 10:22 UTC (05:20 New York, before the US market opened), with `scripts/feasibility_cheapest.py`. Nothing was built. Raw responses are in `data/raw/feasibility/` (not committed). Calls used: 33 of 60 CoinGecko and 30 of 30 Jupiter.

## Verdict: FAIL

| Rule | Result | |
|---|---|---|
| (a) At least 3 of the 5 stocks have 2 or more options on Solana with at least $50k liquidity each | All 5 stocks, each with 2 token versions (xStocks and Backpack Securities) and 3 to 13 qualifying pools | **PASS** |
| (b) For a $1,000 buy, the best-vs-worst cost difference is typically 0.3% or more | Median across the 5 stocks: **0.18%**. Only SPY (0.79%) and AAPL (0.49%) are above 0.3%. | **FAIL** |

The feature is not worth building under the rule set beforehand. The result is the same at $100 (median 0.19%) and $10,000 (median 0.15%).

## How the rule was read

These choices were fixed before any quotes were fetched:

- **Option:** a Solana pool, for any token version, that pairs it with USDC, USDT or SOL and holds at least $50k (CoinGecko's `reserve_in_usd`). Pools against meme coins and other tokens are not routes a USDC buyer would use, so they don't count.
- **Cost:** the effective price paid per token, which is the USDC spent divided by the tokens received in Jupiter's quote. **Best vs worst** = worst effective price / best effective price − 1. This assumes one token of each version represents the same amount of the stock (see Limits).
- **Typically:** the median across the stocks that meet (a), at $1,000.
- **Quotes are per token version, not per pool.** Jupiter routes each quote across all of a token's pools and picks the cheapest route. So the comparison is between token versions, and pools are listed by liquidity only.

## 1. What exists on Solana

Sources: CoinGecko's "Tokenized Stocks" and "Tokenized ETFs" categories with the coin list (for Solana addresses), cross-checked against `/rwas/{id}/tickers`. Note: `/rwas/{id}` no longer returns its `tokens` list, which it did on 1 Dec, so it gave no addresses this time.

| Stock | Token | Issuer | Solana address |
|---|---|---|---|
| TSLA | TSLAx | xStocks | XsDoVfqeBukxuZHWhdvWHBhgEHjGNst4MLodqsJHzoB |
| | TSLA | Backpack Securities | TSLAqBbv4CNCnzWFeB7LmydAyEiNMJtve7DYKLpdK4S |
| | TSLAon | Ondo | KeGv7bsfR4MheC1CkmnAVceoApjrkvBhHYjWb67ondo |
| NVDA | NVDAx | xStocks | Xsc9qvGR1efVDFGLrVsmkzv3qi45LTBjeUKSPmx9qEh |
| | NVDA | Backpack Securities | NVDAVuiB7hwd3m5Wa1JuHNovPaPG6BH1QNztbKFxNjv |
| | NVDAon | Ondo | gEGtLTPNQ7jcg25zTetkbmF7teoDLcrfTnQfmn2ondo |
| AAPL | AAPLx | xStocks | XsbEhLAtcf6HdfpFZ5xEMdqW8nfAvcsP5bdudRLJzJp |
| | AAPL | Backpack Securities | AAPLEDt8RpzPgXyhvFzkMBofvFSQw9gpeMCoUdPdLnB8 |
| | AAPLon | Ondo | 123mYEnRLM2LLYsJW3K6oyYh8uP1fngj732iG638ondo |
| MSTR | MSTRx | xStocks | XsP7xzNPvEHS1m6qfanPUGjNmdnmsLKEoNAnHjdxxyZ |
| | MSTR | Backpack Securities | MSTRdWXMeZxdE8osAQy3fA4rvTY5rgummDSMEx6U7Nz |
| | MSTRon | Ondo | FSz4ouiqXpHuGPcpacZfTzbMjScoj5FfzHkiyu2ondo |
| SPY | SPYx | xStocks | XsoCS1TfEyfFhfvj8EtZ528L3CaKBDBRqRapnBbDF2W |
| | SPY | Backpack Securities | SPYBo66VJPFjh1pXMb9Le53kDYWTK1zzYVDeVRWtsbi |
| | SPYon | Ondo | k18WJUULWheRkSpSquYGdNNmtuE2Vbw1hpuUi92ondo |

Excluded after checking by eye: STRCx and STRCon (Strategy preferred shares, not MSTR), BOT and BOTon (RoboStrategy, a different company), HYGWon (an iShares bond ETF). Robinhood's tokens for these stocks appear in the tickers, but they have no Solana address in CoinGecko's coin list, so they are not counted.

**Ondo has no usable liquidity on Solana.** Its biggest pool for any of the 5 stocks is SPYon against SPYx at about $14k, and its USDC pools hold $1.6k or less. It is not an option under the rule.

### Pools with at least $50k against USDC or SOL

| Stock | Token | DEX | Pair | Pool address | Liquidity | 24h volume |
|---|---|---|---|---|---|---|
| TSLA | TSLAx | Raydium CLMM | USDC | 8aDaBQkTrS6HVMjyc6EZebgdiaXhLYGriDWKWWp1NpFF | $2,258,011 | $2,269,412 |
| | TSLA (Backpack) | Orca | USDC | 4hZm9mBGP4A8hXM9TB7DnfqfYT7qrXr58q8jYXcXLDo3 | $967,639 | $769,657 |
| | TSLAx | Raydium CLMM | USDC | HHQUnUbmWLrYzkscDY1C3deEFbGtiGBGoHjpANogmvum | $357,385 | $145,338 |
| | TSLAx | Byreal | USDC | 6FQQyf7UcyU86TZC1cmAcfC4a18SJyDggEKtQfTJWmfs | $197,461 | $94,980 |
| | TSLAx | Orca | USDC | 9p7abUFv31ycgu9kckvnoqMMvBy67dqTDM2m6HP9xokN | $82,869 | $1,255,271 |
| | TSLA (Backpack) | Raydium CLMM | USDC | 9dTkUprYx2VSvdF8CR3uKqWgZZwboVnEaW9FwX3Td249 | $62,344 | $75,561 |
| | TSLAx | Raydium CLMM | SOL | CKmjDiqBCRqR8xk5FjnFiQXuCFsGchiLv9YwYVnE5RJ8 | $52,832 | $154,000 |
| NVDA | NVDAx | Raydium CLMM | USDC | 49iMatQtoyabsYAQc8GafVq6aeBFVDxSRH44oiatyyw6 | $2,429,909 | $3,909,324 |
| | NVDA (Backpack) | Raydium CLMM | USDC | 8HLazC9JupCbmQViNXmZCaQAHZ5opSk2YHH1Yim5SLaQ | $791,694 | $1,310,587 |
| | NVDA (Backpack) | Raydium CLMM | SOL | 39WocYEPr94xTaR7xpc9phndeH7cm1mBzQTkg7aHh1cZ | $494,711 | $646,521 |
| | NVDAx | Raydium CLMM | SOL | 38rXq2BuwdNcfnwydw6S2srpNK9N4gVzf39f69suPMsF | $449,698 | $732,015 |
| | NVDA (Backpack) | Meteora | USDC | AT2TVoJHLrT2N8c7bvEPp1km8tpjNdtSmeXZPPLBVSGQ | $403,006 | $51,347 |
| | NVDAx | Meteora | SOL | FCn5zw4gAcfRpQgst5ThFuzBGXbbJ6RocVErgC4vJ9j1 | $265,332 | $457,086 |
| | NVDAx | Orca | USDC | 6R4r93V5fcMzc13CL2enEepDSYcr4Qx3ptZBDwudTXCo | $258,954 | $2,434,564 |
| | NVDAx | Byreal | USDC | GjLusGo2z3mnXPmebhhNt9ocMDJgfdxrDFctVF8Ev3Kg | $235,920 | $327,686 |
| | NVDA (Backpack) | Orca | USDC | 3Vj5gFHtctCTLU3u6XAjncjo5mKjAiD6VYU8dSNFL4mb | $142,651 | $94,750 |
| | NVDAx | Orca | SOL | 8Vy5Rjb9vg5nLb8L1r4Di8p9py5BTkp8UJSMHG8AD2zs | $116,817 | $387,054 |
| | NVDA (Backpack) | Orca | USDC | Ge2NifxbjwtbcZhcsPCVz9vt9iAeF1TcBfNdmrVXi69C | $79,937 | $458,265 |
| | NVDAx | Meteora | USDC | 8Xx3VeN92DsZksHs2nXMiJUcR5JBofqmbXqacoeUTj2g | $64,768 | $1,178,486 |
| | NVDAx | Raydium CLMM | USDC | 4KqQN6u1pFKroFE2jVEhoepAMRKPcuAzWVDCgm9zRBYN | $57,635 | $32,366 |
| AAPL | AAPLx | Raydium CLMM | USDC | CKwJZwm7oj3nu4653N1EpDrqXbXAYXoPFiPeEnLouF8y | $377,858 | $180,430 |
| | AAPL (Backpack) | Raydium CLMM | USDC | EJreqSHEfEP2JkKJFfKzHF7gqW3W6PwsaZrNTStWRDT7 | $304,849 | $25,403 |
| | AAPLx | Raydium CLMM | USDC | ApniVWuZbZoruTAJdyJcLBA4AVw4DKGdV5fHxo6qrAZT | $261,217 | $80,445 |
| MSTR | MSTRx | Raydium CLMM | SOL | 2ngTuP7xA581dqX9uJkGRqxmKuehY3k4SDfPebeoRG2J | $521,918 | $359,312 |
| | MSTRx | Raydium CLMM | USDC | RyhF4cksVZY7vcqJpoytHcxcGNKRp27PEGhSnEPpbGv | $315,666 | $89,226 |
| | MSTRx | Orca | SOL | Fxy48ggDe67R8189bnmcsAtdhTMHhFHpMGUXc7CfJH4e | $215,380 | $175,614 |
| | MSTR (Backpack) | Raydium CLMM | USDC | 3Hro9bWkxiyV7ZfH2ZBdqyuNEVZt69ixNyQbAmcvyvys | $208,048 | $287,874 |
| | MSTRx | Byreal | USDC | DmHek82VP6HtBmSz56wDrfr4nJysmtGQhpY7D5HVkGnX | $105,444 | $98,008 |
| | MSTR (Backpack) | ZeroFi | USDC | 9bW3REkYSeZChF4hdjknhzRAonAdPeX6Y45buU6mi9WJ | $85,737 | $238,751 |
| SPY | SPYx | Raydium CLMM | USDC | 6truu3rZuiB9rKQg4VYC3Dt3QwV7DgwGqXrYUcrvnDDE | $1,965,063 | $609,983 |
| | SPYx | Raydium CLMM | SOL | BS9uyGV6XmNnPkM4f3xgxCdQEaFv7RSKs6fwrpvYHxfL | $413,175 | $456,009 |
| | SPYx | Byreal | USDC | 27x6aSxcAm6SoazoxmmTtFg6fWMQuNmdKJmHagq1DUZy | $216,703 | $838,871 |
| | SPYx | Raydium CLMM | USDC | 4pCZCVEiYyT4efNdXUdL2tJF8VGMgiMXrZWq6FiNXhRw | $214,925 | $2,396,293 |
| | SPY (Backpack) | Raydium CLMM | USDC | GhUirLuWhXoHfyTGadP8R6BUJXVqQPvq6VankLmiHAKv | $183,645 | $6,329 |
| | SPYx | Orca | USDC | Fae5dWVntUt6zbWu2voXxioDpMii7SqQwtsxBmoVCsHR | $161,538 | $164,423 |
| | SPYx | Raydium CLMM | USDC | 7sHMnvE7WqP7vQFWJGEnMT4vZg6Za9K7PpddDoXJCqME | $74,028 | $2,044 |
| | SPY (Backpack) | ZeroFi | USDC | 139mzbV4VskSW8WUiBw5ehyptwUFPwhy7csa3YJstcfL | $67,778 | $304,202 |

The pool endpoint returned 42 to 47 pools per stock across all versions. Most are pairs with meme coins (pump.fun, LaunchLab and similar). These pools, and USDC or SOL pools under $50k, are in the raw files.

## 2. Cost of buying with USDC (Jupiter quotes)

Jupiter's free public quote API (`lite-api.jup.ag/swap/v1/quote`, no signup, no key) worked: the TSLAx test quote returned, and so did all 30 quotes, with 0.5% slippage allowed. **Effective price** is the USDC spent per token received. **Impact** is Jupiter's own price-impact estimate. **vs best** is how much more this option cost per token than the cheapest version of the same stock at that amount.

### TSLA

| Option | $100 | $1,000 | $10,000 |
|---|---|---|---|
| TSLAx (xStocks): effective price / impact / vs best | $418.16 / 0.05% / **best** | $418.56 / 0.15% / **best** | $418.76 / 0.20% / **best** |
| TSLA (Backpack): effective price / impact / vs best | $418.95 / 0.00% / +0.19% | $419.29 / 0.05% / +0.18% | $419.88 / 0.19% / +0.27% |
| **Best vs worst** | **0.19%** | **0.18%** | **0.27%** |

### NVDA

| Option | $100 | $1,000 | $10,000 |
|---|---|---|---|
| NVDAx (xStocks) | $153.13 / 0.00% / +0.12% | $153.14 / 0.00% / +0.08% | $153.19 / 0.01% / +0.15% |
| NVDA (Backpack) | $152.94 / 0.00% / **best** | $153.02 / 0.01% / **best** | $152.97 / 0.00% / **best** |
| **Best vs worst** | **0.12%** | **0.08%** | **0.15%** |

### AAPL

| Option | $100 | $1,000 | $10,000 |
|---|---|---|---|
| AAPLx (xStocks) | $355.04 / 0.09% / +0.56% | $355.07 / 0.09% / +0.49% | $355.28 / 0.15% / +0.04% |
| AAPL (Backpack) | $353.06 / 0.00% / **best** | $353.36 / 0.00% / **best** | $355.15 / 0.29% / **best** |
| **Best vs worst** | **0.56%** | **0.49%** | **0.04%** |

### MSTR

| Option | $100 | $1,000 | $10,000 |
|---|---|---|---|
| MSTRx (xStocks) | $83.17 / 0.41% / +0.08% | $83.24 / 0.49% / +0.13% | $83.43 / 0.71% / **best** |
| MSTR (Backpack) | $83.11 / 0.29% / **best** | $83.14 / 0.33% / **best** | $83.46 / 0.72% / +0.04% |
| **Best vs worst** | **0.08%** | **0.13%** | **0.04%** |

### SPY

| Option | $100 | $1,000 | $10,000 |
|---|---|---|---|
| SPYx (xStocks) | $742.50 / 0.02% / +0.79% | $742.61 / 0.03% / +0.79% | $743.30 / 0.13% / +0.71% |
| SPY (Backpack) | $736.66 / 0.00% / **best** | $736.78 / 0.01% / **best** | $738.03 / 0.18% / **best** |
| **Best vs worst** | **0.79%** | **0.79%** | **0.72%** |

### Summary: best vs worst

| Stock | $100 | $1,000 | $10,000 |
|---|---|---|---|
| TSLA | 0.19% | 0.18% | 0.27% |
| NVDA | 0.12% | 0.08% | 0.15% |
| AAPL | 0.56% | 0.49% | 0.04% |
| MSTR | 0.08% | 0.13% | 0.04% |
| SPY | 0.79% | 0.79% | 0.72% |
| **Median** | **0.19%** | **0.18%** | **0.15%** |

## The two large gaps may not be real savings

SPY and AAPL are the only stocks above 0.3%. In both, xStocks is the dearer option. In `validation.md` (2 Dec 2026), xStocks tokens for SPY and AAPL traded at a growing premium over the official price (about +0.5% and +0.3% by late 2026), possibly because dividends are reinvested into the token. If one SPYx represents slightly more than one share, part of its higher price buys more stock and is not an extra cost.

- **SPY:** the gap matches the difference in mid prices (SPYx is about 0.8% above Backpack's SPY), which fits that explanation.
- **AAPL:** this can't be separated. Backpack's AAPL quote filled 0.26% *below* CoinGecko's mid price for it, so that mid price looks out of date.

**This does not change the verdict.** Correcting for it could only make the SPY and AAPL gaps smaller, and the median is set by TSLA (0.18%), so (b) still fails.

## Limits

- **One snapshot**, taken before the US market opened on a Wednesday. Gaps may be different during market hours, when issuers mint and redeem, and at weekends. "Typically" here means across the 5 stocks at one moment, not across time.
- **Same exposure per token is assumed** across issuers. Neither issuer's share multiplier or dividend treatment was checked.
- **Quotes are per token version.** Jupiter already routes across all pools of a token, so differences between pools of the same token were not measured.
- Jupiter's quote does not include Solana network fees or the fee to swap into USDC first.
- CoinGecko's liquidity counts both sides of a pool. The pool listing returns at most 20 pools per token, so 10 of the 15 tokens may have more pools. This cannot change (a), which already passes.
