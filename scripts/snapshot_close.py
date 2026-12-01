"""Record one reading of TSLAx prices and the Tesla derivatives index, around the NASDAQ close.

Run from the project folder:  .venv/bin/python scripts/snapshot_close.py
Each run makes 4 API calls, appends one row to data/snapshots.csv, and saves the
raw responses to data/raw/snapshots/ (ignored by git) so every number can be checked later.
"""

import csv
import json
import os
import statistics
import sys
import time
from datetime import datetime, timezone
from pathlib import Path
from zoneinfo import ZoneInfo

ROOT = Path(__file__).resolve().parents[1]
CSV_PATH = ROOT / "data" / "snapshots.csv"
RAW_DIR = ROOT / "data" / "raw" / "snapshots"
BASE_URL = "https://pro-api.coingecko.com/api/v3"
MAX_CALLS = 5
COIN_ID = "tesla-xstock"
RWA_ID = "tesla"
SOLANA_ADDRESS = "XsDoVfqeBukxuZHWhdvWHBhgEHjGNst4MLodqsJHzoB"
FRESH_MINUTES = 60  # ignore derivative contracts not traded in the last hour

COLUMNS = [
    "run_utc", "run_lagos",
    "token_price_usd", "token_last_updated_utc",
    "pool_price_usd", "pool_name", "pool_dex", "pool_liquidity_usd", "pool_address",
    "index_median", "index_min", "index_max", "index_contracts_used", "index_contracts_total",
    "underlying_current_price",
    "api_calls", "problems",
]


def parse_token(markets):
    """CoinGecko's price for the TSLAx token (all chains combined)."""
    row = next(m for m in markets if m["id"] == COIN_ID)
    return {"token_price_usd": row["current_price"], "token_last_updated_utc": row["last_updated"]}


def parse_biggest_pool(pools):
    """TSLAx price in the Solana pool with the most liquidity."""
    me = f"solana_{SOLANA_ADDRESS}"
    biggest = max(pools["data"], key=lambda p: float(p["attributes"].get("reserve_in_usd") or 0))
    info, links = biggest["attributes"], biggest["relationships"]
    side = "base" if links["base_token"]["data"]["id"] == me else "quote"
    return {
        "pool_price_usd": float(info[f"{side}_token_price_usd"]),
        "pool_name": info["name"],
        "pool_dex": links["dex"]["data"]["id"],
        "pool_liquidity_usd": round(float(info["reserve_in_usd"]), 2),
        "pool_address": info["address"],
    }


def parse_index(tickers, now):
    """Median 'index' across Tesla contracts labelled TSLA that traded in the last hour.

    Contracts labelled TSLAX are left out because they may follow the token, not the share.
    """
    used = [
        float(t["index"]) for t in tickers
        if t.get("index_id") == "TSLA" and t.get("index") is not None
        and t.get("last_traded_at") and now.timestamp() - t["last_traded_at"] <= FRESH_MINUTES * 60
    ]
    out = {"index_contracts_used": len(used), "index_contracts_total": len(tickers)}
    if used:
        out.update(index_median=statistics.median(used), index_min=min(used), index_max=max(used))
    return out


def parse_underlying(underlyings):
    """CoinGecko's 'current_price' for Tesla on the derivatives underlyings list."""
    row = next(u for u in underlyings if u["id"] == RWA_ID)
    return {"underlying_current_price": row["current_price"]}


def append_row(path, row):
    path.parent.mkdir(parents=True, exist_ok=True)
    is_new = not path.exists()
    with path.open("a", newline="") as f:
        writer = csv.DictWriter(f, fieldnames=COLUMNS)
        if is_new:
            writer.writeheader()
        writer.writerow({c: row.get(c, "") for c in COLUMNS})


def main():
    import requests
    from dotenv import load_dotenv

    load_dotenv(ROOT / ".env")
    key = os.getenv("COINGECKO_API_KEY", "").strip()
    if not key:
        sys.exit("COINGECKO_API_KEY is empty. Add it to the .env file.")

    now = datetime.now(timezone.utc)
    stamp = now.strftime("%Y%m%dT%H%M%SZ")
    RAW_DIR.mkdir(parents=True, exist_ok=True)
    session = requests.Session()
    session.headers.update({"x-cg-pro-api-key": key, "accept": "application/json"})

    row = {
        "run_utc": now.isoformat(timespec="seconds"),
        "run_lagos": now.astimezone(ZoneInfo("Africa/Lagos")).strftime("%Y-%m-%d %H:%M:%S"),
    }
    problems, calls = [], 0
    steps = [
        ("token", "/coins/markets", {"vs_currency": "usd", "ids": COIN_ID}, parse_token),
        ("pools", f"/onchain/networks/solana/tokens/{SOLANA_ADDRESS}/pools", {}, parse_biggest_pool),
        ("derivatives", "/derivatives", {"rwa_ids": RWA_ID, "per_page": 100}, lambda d: parse_index(d, now)),
        ("underlyings", "/derivatives/underlyings", {"rwa_ids": RWA_ID, "underlying_type": "rwa"}, parse_underlying),
    ]
    assert len(steps) <= MAX_CALLS

    for name, path, params, parse in steps:
        if calls:
            time.sleep(2)
        calls += 1
        try:
            response = session.get(BASE_URL + path, params=params, timeout=30)
            text = response.text.replace(key, "[hidden]")
            (RAW_DIR / f"{stamp}_{name}.json").write_text(text)
            if response.status_code != 200:
                problems.append(f"{name}: status {response.status_code}")
                continue
            row.update(parse(json.loads(text)))
        except Exception as exc:  # keep going so one failure does not lose the whole reading
            problems.append(f"{name}: {type(exc).__name__}")

    row["api_calls"] = calls
    row["problems"] = "; ".join(problems)
    append_row(CSV_PATH, row)

    print(f"Saved one row to {CSV_PATH.relative_to(ROOT)} ({calls} API calls).")
    for column in COLUMNS:
        print(f"  {column}: {row.get(column, '')}")


if __name__ == "__main__":
    main()
