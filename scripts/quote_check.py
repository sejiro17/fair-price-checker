"""Quote check for the liquidity warning (liquidity_check.md, section 2).

Run from the project folder:  .venv/bin/python scripts/quote_check.py
For each of the 10 tokens: a Jupiter quote to BUY with $1,000 USDC, then a quote to SELL the tokens that
$1,000 bought back into USDC. One Jupiter price call gives each token's current price for reference.
Appends one row per token and side to data/quotes.csv (not committed) and saves raw responses to
data/raw/quotes/<run_id>/. Uses Jupiter's free public API (no key). At most 30 calls per run.

All costs are Jupiter's estimates from quotes, not executed trades:
  price_impact_pct    Jupiter's own price-impact figure for the quote
  cost_vs_price_pct   how much worse than the current Jupiter price the quote is (positive = costs you)
  round_trip_cost_pct 1 - USDC back from selling / USDC spent buying (needs no reference price)
"""

import csv
import json
import time
from datetime import datetime, timezone
from pathlib import Path
from zoneinfo import ZoneInfo

import requests

ROOT = Path(__file__).resolve().parents[1]
OUT_CSV = ROOT / "data" / "quotes.csv"
RAW = ROOT / "data" / "raw" / "quotes"
QUOTE_URL = "https://lite-api.jup.ag/swap/v1/quote"
PRICE_URL = "https://lite-api.jup.ag/price/v3"
USDC, USDC_DECIMALS = "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v", 6
USD = 1_000
MAX_CALLS, PAUSE = 30, 1.2
# Mint and decimals from CoinGecko /onchain/networks/solana/tokens/multi, saved 2 Dec 2026
# (data/raw/feasibility/tokens_multi.json).
TOKENS = [
    ("TSLA", "TSLAx", "xStocks", "XsDoVfqeBukxuZHWhdvWHBhgEHjGNst4MLodqsJHzoB", 8),
    ("TSLA", "TSLA", "Backpack Securities", "TSLAqBbv4CNCnzWFeB7LmydAyEiNMJtve7DYKLpdK4S", 6),
    ("NVDA", "NVDAx", "xStocks", "Xsc9qvGR1efVDFGLrVsmkzv3qi45LTBjeUKSPmx9qEh", 8),
    ("NVDA", "NVDA", "Backpack Securities", "NVDAVuiB7hwd3m5Wa1JuHNovPaPG6BH1QNztbKFxNjv", 6),
    ("AAPL", "AAPLx", "xStocks", "XsbEhLAtcf6HdfpFZ5xEMdqW8nfAvcsP5bdudRLJzJp", 8),
    ("AAPL", "AAPL", "Backpack Securities", "AAPLEDt8RpzPgXyhvFzkMBofvFSQw9gpeMCoUdPdLnB8", 6),
    ("MSTR", "MSTRx", "xStocks", "XsP7xzNPvEHS1m6qfanPUGjNmdnmsLKEoNAnHjdxxyZ", 8),
    ("MSTR", "MSTR", "Backpack Securities", "MSTRdWXMeZxdE8osAQy3fA4rvTY5rgummDSMEx6U7Nz", 6),
    ("SPY", "SPYx", "xStocks", "XsoCS1TfEyfFhfvj8EtZ528L3CaKBDBRqRapnBbDF2W", 8),
    ("SPY", "SPY", "Backpack Securities", "SPYBo66VJPFjh1pXMb9Le53kDYWTK1zzYVDeVRWtsbi", 6),
]
FIELDS = ["run_id", "run_utc", "run_lagos", "ny_day", "ticker", "token", "issuer", "side", "usdc", "tokens",
          "effective_price", "jupiter_price", "price_impact_pct", "cost_vs_price_pct", "round_trip_cost_pct",
          "route", "quoted_utc", "status"]


class Jupiter:
    def __init__(self, run_dir):
        self.calls, self.run_dir, self.session = 0, run_dir, requests.Session()

    def get(self, url, params, name):
        """One GET, saved raw. Returns (json or None, status text). No retry, to keep within the call cap."""
        if self.calls >= MAX_CALLS:
            return None, "skipped: call cap reached"
        self.calls += 1
        time.sleep(PAUSE)
        try:
            r = self.session.get(url, params=params, timeout=30)
            data = r.json() if r.headers.get("content-type", "").startswith("application/json") else None
            status = "ok" if r.status_code == 200 and data is not None else f"http {r.status_code}"
        except (requests.RequestException, ValueError) as exc:
            data, status = None, f"error: {type(exc).__name__}"
        (self.run_dir / f"{name}.json").write_text(json.dumps({"status": status, "response": data}))
        return data, status


def main():
    now = datetime.now(timezone.utc)
    run_id = now.strftime("%Y%m%dT%H%M%SZ")
    run_dir = RAW / run_id
    run_dir.mkdir(parents=True, exist_ok=True)
    jup = Jupiter(run_dir)

    prices, _ = jup.get(PRICE_URL, {"ids": ",".join(t[3] for t in TOKENS)}, "prices")
    price_of = {mint: float(v["usdPrice"]) for mint, v in (prices or {}).items() if v and "usdPrice" in v}

    base = {"run_id": run_id, "run_utc": now.isoformat(timespec="seconds"),
            "run_lagos": now.astimezone(ZoneInfo("Africa/Lagos")).isoformat(timespec="seconds"),
            "ny_day": now.astimezone(ZoneInfo("America/New_York")).strftime("%a %Y-%m-%d")}
    rows = []
    for ticker, token, issuer, mint, decimals in TOKENS:
        ref = price_of.get(mint)
        row = {**base, "ticker": ticker, "token": token, "issuer": issuer, "jupiter_price": ref}

        buy, status = jup.get(QUOTE_URL, {"inputMint": USDC, "outputMint": mint, "amount": USD * 10**USDC_DECIMALS,
                                          "slippageBps": 50}, f"buy_{token}_{mint[:6]}")
        if not (buy and "outAmount" in buy):
            rows.append({**row, "side": "buy", "usdc": USD, "status": status if status != "ok" else "no outAmount"})
            rows.append({**row, "side": "sell", "status": "skipped: buy quote failed"})
            continue
        got = int(buy["outAmount"]) / 10**decimals
        rows.append({**row, "side": "buy", "usdc": USD, "tokens": got, "effective_price": USD / got,
                     "price_impact_pct": 100 * float(buy.get("priceImpactPct", "nan")),
                     "cost_vs_price_pct": 100 * (USD / got / ref - 1) if ref else None,
                     "route": route(buy), "quoted_utc": utc_now(), "status": "ok"})

        sell, status = jup.get(QUOTE_URL, {"inputMint": mint, "outputMint": USDC, "amount": buy["outAmount"],
                                           "slippageBps": 50}, f"sell_{token}_{mint[:6]}")
        if not (sell and "outAmount" in sell):
            rows.append({**row, "side": "sell", "tokens": got, "status": status if status != "ok" else "no outAmount"})
            continue
        back = int(sell["outAmount"]) / 10**USDC_DECIMALS
        rows.append({**row, "side": "sell", "usdc": back, "tokens": got, "effective_price": back / got,
                     "price_impact_pct": 100 * float(sell.get("priceImpactPct", "nan")),
                     "cost_vs_price_pct": 100 * (1 - back / got / ref) if ref else None,
                     "round_trip_cost_pct": 100 * (1 - back / USD),
                     "route": route(sell), "quoted_utc": utc_now(), "status": "ok"})

    new = not OUT_CSV.exists()
    with OUT_CSV.open("a", newline="") as f:
        w = csv.DictWriter(f, fieldnames=FIELDS)
        if new:
            w.writeheader()
        w.writerows(rows)

    ok = sum(r["status"] == "ok" for r in rows)
    print(f"Run {run_id} ({base['ny_day']} New York): {ok} of {len(rows)} quotes ok, {jup.calls} Jupiter calls. "
          f"Prices for {len(price_of)} of {len(TOKENS)} tokens.")
    for r in rows:
        if r["status"] == "ok":
            extra = f" | round trip {r['round_trip_cost_pct']:.2f}%" if r["side"] == "sell" else ""
            vs = f"{r['cost_vs_price_pct']:+.2f}%" if r["cost_vs_price_pct"] is not None else "n/a"
            print(f"  {r['token']:6} {r['side']:4} impact {r['price_impact_pct']:.2f}% | vs price {vs}{extra}")
        else:
            print(f"  {r['token']:6} {r['side']:4} {r['status']}")
    print(f"Appended to {OUT_CSV.relative_to(ROOT)}")


def route(q):
    return " > ".join(s["swapInfo"].get("label", "?") for s in q.get("routePlan", []))


def utc_now():
    return datetime.now(timezone.utc).isoformat(timespec="seconds")


if __name__ == "__main__":
    main()
