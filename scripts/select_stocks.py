"""Step 1: choose the tokens to download.

Run from the project folder:  .venv/bin/python scripts/select_stocks.py
Picks the 15 xStocks stocks with a Solana address and the most 24h volume (after the
exclusions below), adds the chosen ETFs, finds each token's biggest Solana pool, and
writes data/raw/history/selection.json for scripts/pull_history.py.
Saved responses are reused, so a rerun only calls for what is missing.
"""

import json
import sys
from datetime import datetime, timezone

from cg import HISTORY, ROOT, Client, cached_json

RWAS_LIST = ROOT / "data" / "raw" / "e_rwas_list.json"  # saved on day 1, used for stock vs ETF
CATEGORY = "xstocks-ecosystem"
TOP_N = 15
EXCLUDE_TICKERS = {"ANT", "SPCX", "SKHY"}  # private companies or no US listing to compare against
ETF_TICKERS = ["SPY", "QQQ"]  # added on top of the 15 stocks


def main():
    client = Client()
    lookup = HISTORY / "_lookup"
    markets = cached_json(client, "/coins/markets",
                          {"vs_currency": "usd", "category": CATEGORY, "per_page": 250, "page": 1},
                          lookup / "markets.json", "markets")
    coins = cached_json(client, "/coins/list", {"include_platform": "true"}, lookup / "coins_list.json", "coin list")
    if markets is None or coins is None:
        sys.exit("Lookup failed; see data/raw/history/_errors.log")
    platforms = {c["id"]: c.get("platforms") or {} for c in coins}
    asset_type = {r["symbol"].upper(): r["asset_type"] for r in json.loads(RWAS_LIST.read_text())}

    stocks, etfs = [], {}
    for coin in sorted(markets, key=lambda c: c.get("total_volume") or 0, reverse=True):
        address = platforms.get(coin["id"], {}).get("solana")
        symbol = coin["symbol"]
        if not address or not symbol.lower().endswith("x"):
            continue
        ticker = symbol[:-1].upper()
        entry = {"coin_id": coin["id"], "token_symbol": ticker + "x", "stock_ticker": ticker,
                 "asset_type": asset_type.get(ticker, "unknown"), "solana_address": address,
                 "volume_24h_usd": coin.get("total_volume") or 0}
        if entry["asset_type"] == "stock" and ticker not in EXCLUDE_TICKERS:
            stocks.append(entry)
        elif entry["asset_type"] == "etf" and ticker in ETF_TICKERS:
            etfs[ticker] = entry
    missing = [t for t in ETF_TICKERS if t not in etfs]
    if missing:
        sys.exit(f"ETFs not found with a Solana address: {missing}")
    chosen = stocks[:TOP_N] + [etfs[t] for t in ETF_TICKERS]

    for entry in chosen:
        data = cached_json(client, f"/onchain/networks/solana/tokens/{entry['solana_address']}/pools", {},
                           HISTORY / entry["coin_id"] / "pools.json", f"{entry['coin_id']} pools")
        if not data or not data.get("data"):
            sys.exit(f"No pools for {entry['coin_id']}; see the error log.")
        pools = data["data"]
        biggest = max(pools, key=lambda p: float(p["attributes"].get("reserve_in_usd") or 0))
        entry.update(
            launch_date=min(p["attributes"]["pool_created_at"] for p in pools)[:10],
            pool_address=biggest["attributes"]["address"],
            pool_name=biggest["attributes"]["name"],
            pool_created_at=biggest["attributes"]["pool_created_at"],
            pool_liquidity_usd=round(float(biggest["attributes"]["reserve_in_usd"])),
            pools_seen=len(pools),
        )

    selection = {
        "made_utc": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "volume_as_of": max(c["last_updated"] for c in markets if c.get("last_updated")),
        "excluded_tickers": sorted(EXCLUDE_TICKERS),
        "chosen": chosen,
    }
    (HISTORY / "selection.json").write_text(json.dumps(selection, indent=2))
    print(f"{len(chosen)} tokens chosen. API calls this run: {client.calls_this_run}; "
          f"running total: {client.calls_used()}.")
    for e in chosen:
        print(f"  {e['token_symbol']:7} {e['asset_type']:5} launch {e['launch_date']}  "
              f"pool {e['pool_name']} created {e['pool_created_at'][:10]}, liquidity ${e['pool_liquidity_usd']:,}")


if __name__ == "__main__":
    main()
