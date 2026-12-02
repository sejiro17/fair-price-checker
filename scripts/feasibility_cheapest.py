"""Feasibility check: a "cheapest place to buy right now" feature. Builds nothing for the app.

Run from the project folder:  .venv/bin/python scripts/feasibility_cheapest.py
Step 1 (CoinGecko, at most 60 calls): every tokenized version of TSLA, NVDA, AAPL, MSTR and SPY on Solana,
  from /rwas/{id}, /rwas/{id}/tickers and the tokenized stock/ETF categories, and each version's Solana pools.
Step 2 (Jupiter public quote API, at most 30 calls): quotes to buy $100, $1,000 and $10,000 with USDC.
Raw responses are saved to data/raw/feasibility/ (not committed) and reused on rerun, so a rerun makes no new calls.
"""

import json
import sys
import time
from pathlib import Path

import requests

sys.path.insert(0, str(Path(__file__).resolve().parent))
from cg import Client  # noqa: E402

ROOT = Path(__file__).resolve().parents[1]
RAW = ROOT / "data" / "raw" / "feasibility"
STOCKS = {"TSLA": "tesla", "NVDA": "nvidia", "AAPL": "apple", "MSTR": "microstrategy", "SPY": "spdr-s-p-500-etf-trust"}
NAMES = {"TSLA": ["tesla"], "NVDA": ["nvidia"], "AAPL": ["apple inc", "apple ("], "MSTR": ["strategy", "microstrategy"],
         "SPY": ["s&p 500 etf trust", "spdr s&p 500"]}
CATEGORIES = {"tokenized-stock": 4, "tokenized-exchange-traded-funds-etfs": 2}  # category: max pages of 250
# Matched by name or symbol but not the common stock/ETF itself (checked by eye on 2 Dec 2026).
NOT_THE_STOCK = {"STRCX": "Strategy preferred shares", "STRCON": "Strategy preferred shares",
                 "BOT": "RoboStrategy, a different company", "BOTON": "RoboStrategy, a different company",
                 "HYGWON": "iShares bond ETF"}
ISSUERS = {"xstock": "xStocks", "ondo": "Ondo", "backpack": "Backpack Securities"}
CG_MAX, JUP_MAX = 60, 30
QUOTE_ASSETS = {"USDC", "USDT", "SOL", "WSOL"}
MIN_LIQUIDITY = 50_000


class BudgetClient(Client):
    """The project's CoinGecko client, with its own call counter for this check (hard cap CG_MAX)."""
    budget_file = RAW / "_coingecko_calls.json"

    @classmethod
    def calls_used(cls):
        return json.loads(cls.budget_file.read_text())["calls"] if cls.budget_file.exists() else 0

    def _count_one(self):
        used = self.calls_used()
        if used >= CG_MAX:
            raise RuntimeError(f"CoinGecko budget of {CG_MAX} calls reached")
        RAW.mkdir(parents=True, exist_ok=True)
        self.budget_file.write_text(json.dumps({"calls": used + 1}))


def cached(client, path, params, name):
    f = RAW / f"{name}.json"
    if f.exists():
        return json.loads(f.read_text())
    data = client.get_json(path, params, name)
    if data is not None:
        RAW.mkdir(parents=True, exist_ok=True)
        f.write_text(json.dumps(data))
    return data


def discover(client):
    """Every token version with a Solana address, with where it was found."""
    versions = {}  # (ticker, solana address) -> info

    def add(ticker, coin_id, symbol, name, issuer, address, source):
        if symbol.upper() in NOT_THE_STOCK:
            return
        if issuer == "?":
            issuer = next((v for k, v in ISSUERS.items() if k in name.lower()), "other")
        key = (ticker, address)
        v = versions.setdefault(key, {"ticker": ticker, "coin_id": coin_id, "symbol": symbol.upper(), "name": name,
                                      "issuer": issuer, "solana_address": address, "found_in": []})
        v["found_in"].append(source)

    for ticker, rwa_id in STOCKS.items():
        detail = cached(client, f"/rwas/{rwa_id}", {}, f"rwas_{ticker}")
        cached(client, f"/rwas/{rwa_id}/tickers", {}, f"rwas_tickers_{ticker}")
        for t in (detail or {}).get("tokens", []):
            sol = (t.get("platforms") or {}).get("solana")
            if sol:
                add(ticker, t["id"], t["symbol"], t["name"], (t.get("issuer_details") or {}).get("name", "?"), sol,
                    "rwas")

    coins = cached(client, "/coins/list", {"include_platform": "true"}, "coins_list")
    platforms = {c["id"]: c.get("platforms") or {} for c in coins or []}
    for cat, max_pages in CATEGORIES.items():
        for page in range(1, max_pages + 1):
            rows = cached(client, "/coins/markets", {"vs_currency": "usd", "category": cat, "per_page": 250,
                                                     "page": page}, f"markets_{cat}_p{page}") or []
            for c in rows:
                name, sym = c["name"].lower(), c["symbol"].lower()
                sol = platforms.get(c["id"], {}).get("solana")
                for ticker, keys in NAMES.items():
                    if sol and (any(k in name for k in keys) or ticker.lower() in sym):
                        add(ticker, c["id"], c["symbol"], c["name"], "?", sol, f"category {cat}")
            if len(rows) < 250:
                break
    return versions


def pools_for(client, versions):
    out = []
    for (ticker, address), v in versions.items():
        data = cached(client, f"/onchain/networks/solana/tokens/{address}/pools", {"include": "dex,base_token,quote_token"},
                      f"pools_{v['symbol']}_{address[:6]}")
        tokens = {i["id"]: i["attributes"].get("symbol", "?") for i in (data or {}).get("included", [])
                  if i.get("type") == "token"}
        for p in (data or {}).get("data", []):
            a, r = p["attributes"], p["relationships"]
            base = r["base_token"]["data"]["id"].split("_", 1)[1]
            other = r["quote_token" if base == address else "base_token"]["data"]["id"]
            out.append({"ticker": ticker, "symbol": v["symbol"], "pool": a["address"], "name": a["name"],
                        "dex": r["dex"]["data"]["id"], "other_side": tokens.get(other, other.split("_", 1)[1][:8]),
                        "liquidity_usd": float(a.get("reserve_in_usd") or 0),
                        "volume_24h_usd": float((a.get("volume_usd") or {}).get("h24") or 0)})
    return out


JUP_URL = "https://lite-api.jup.ag/swap/v1/quote"  # Jupiter's free public quote API: no signup, no key
USDC = "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v"
AMOUNTS = [100, 1_000, 10_000]  # USD of USDC spent
JUP_BUDGET = RAW / "_jupiter_calls.json"


def jupiter_quote(symbol, mint, usd):
    """One quote to buy `mint` with `usd` USDC. Saved and reused; counts against JUP_MAX; no retry."""
    f = RAW / f"jup_{symbol}_{mint[:6]}_{usd}.json"
    if f.exists():
        return json.loads(f.read_text())
    used = json.loads(JUP_BUDGET.read_text())["calls"] if JUP_BUDGET.exists() else 0
    if used >= JUP_MAX:
        raise RuntimeError(f"Jupiter budget of {JUP_MAX} calls reached")
    JUP_BUDGET.write_text(json.dumps({"calls": used + 1}))
    time.sleep(1.1)
    params = {"inputMint": USDC, "outputMint": mint, "amount": usd * 10**6, "slippageBps": 50}
    try:
        r = requests.get(JUP_URL, params=params, timeout=30)
        data = {"_status": r.status_code, "_fetched_utc": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
                **(r.json() if r.headers.get("content-type", "").startswith("application/json") else {"_text": r.text[:500]})}
    except requests.RequestException as exc:
        data = {"_status": None, "_error": type(exc).__name__}
    f.write_text(json.dumps(data))
    return data


def quotes(client, versions, pools):
    tradable = [v for v in versions.values()
                if any(p["symbol"] == v["symbol"] and p["ticker"] == v["ticker"] and p["other_side"] in QUOTE_ASSETS
                       and p["liquidity_usd"] >= MIN_LIQUIDITY for p in pools)]
    addrs = ",".join(v["solana_address"] for v in tradable)
    info = cached(client, f"/onchain/networks/solana/tokens/multi/{addrs}", {}, "tokens_multi")
    meta = {t["attributes"]["address"]: t["attributes"] for t in info["data"]}

    test = next(v for v in tradable if v["symbol"] == "TSLAX")
    first = jupiter_quote(test["symbol"], test["solana_address"], 1_000)
    if first.get("_status") != 200 or "outAmount" not in first:
        print("Jupiter test quote failed:", {k: first[k] for k in first if k.startswith("_")})
        return None
    rows = []
    for v in tradable:
        m = meta[v["solana_address"]]
        mid = float(m["price_usd"])
        for usd in AMOUNTS:
            q = jupiter_quote(v["symbol"], v["solana_address"], usd)
            row = {"ticker": v["ticker"], "symbol": v["symbol"], "issuer": v["issuer"], "usd": usd, "mid_usd": mid}
            if q.get("_status") == 200 and "outAmount" in q:
                tokens = int(q["outAmount"]) / 10 ** int(m["decimals"])
                row |= {"tokens": tokens, "eff_price": usd / tokens, "impact_pct": 100 * float(q["priceImpactPct"]),
                        "cost_vs_own_mid_pct": 100 * (usd / tokens / mid - 1),
                        "route": " > ".join(s["swapInfo"].get("label", "?") for s in q["routePlan"]),
                        "fetched_utc": q["_fetched_utc"]}
            rows.append(row)
    return rows


def main():
    client = BudgetClient()
    versions = discover(client)
    if "--discover-only" in sys.argv:
        for v in versions.values():
            print(v["ticker"], v["symbol"], v["issuer"], v["name"], sorted(set(v["found_in"])))
        print(f"CoinGecko calls used for this check: {BudgetClient.calls_used()} of {CG_MAX}")
        return
    pools = pools_for(client, versions)
    (RAW / "_versions.json").write_text(json.dumps(list(versions.values()), indent=1))
    (RAW / "_pools.json").write_text(json.dumps(pools, indent=1))
    print(f"CoinGecko calls used for this check: {BudgetClient.calls_used()} of {CG_MAX}")
    for v in versions.values():
        print(v["ticker"], v["symbol"], v["issuer"], v["solana_address"], sorted(set(v["found_in"])))
    for p in sorted(pools, key=lambda p: (p["ticker"], -p["liquidity_usd"])):
        if p["other_side"] in QUOTE_ASSETS and p["liquidity_usd"] >= MIN_LIQUIDITY:
            print(f"{p['ticker']:5} {p['symbol']:8} {p['dex']:15} vs {p['other_side']:5} {p['pool']} "
                  f"liq ${p['liquidity_usd']:>11,.0f} vol24h ${p['volume_24h_usd']:>11,.0f}")
    if "--pools-only" in sys.argv:
        return
    rows = quotes(client, versions, pools)
    print(f"CoinGecko calls: {BudgetClient.calls_used()} of {CG_MAX}; Jupiter calls: "
          f"{json.loads(JUP_BUDGET.read_text())['calls'] if JUP_BUDGET.exists() else 0} of {JUP_MAX}")
    if rows is None:
        return
    import pandas as pd
    q = pd.DataFrame(rows)
    (RAW / "_quotes.json").write_text(q.to_json(orient="records", indent=1))
    q["vs_best_pct"] = 100 * (q["eff_price"] / q.groupby(["ticker", "usd"])["eff_price"].transform("min") - 1)
    print(q.drop(columns=["tokens"]).round(4).to_string(index=False))
    spread = q.groupby(["ticker", "usd"])["eff_price"].agg(lambda s: 100 * (s.max() / s.min() - 1)).unstack()
    print("\nBest-vs-worst difference, % (worst effective price / best - 1):\n", spread.round(3))
    print("Median across stocks at $1,000:", round(spread[1_000].median(), 3), "%  (rule b: >= 0.3%)")


if __name__ == "__main__":
    main()
