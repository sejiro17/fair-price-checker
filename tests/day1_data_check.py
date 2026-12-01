"""Day 1 data check: what does our CoinGecko plan return for tokenized US stocks on Solana?

Run from anywhere:  .venv/bin/python tests/day1_data_check.py
Full responses are saved in data/raw/ (ignored by git).
"""

import json
import os
import sys
import time
from datetime import datetime, timezone
from pathlib import Path
from zoneinfo import ZoneInfo

import pandas as pd
import requests
from dotenv import load_dotenv

ROOT = Path(__file__).resolve().parents[1]
RAW = ROOT / "data" / "raw"
BASE_URL = "https://pro-api.coingecko.com/api/v3"
MAX_CALLS = 39
PAUSE_SECONDS = 2
PREFERRED_SYMBOLS = ["tslax", "nvdax"]

load_dotenv(ROOT / ".env")
API_KEY = os.getenv("COINGECKO_API_KEY", "").strip()
if not API_KEY:
    sys.exit("COINGECKO_API_KEY is empty. Add it to the .env file.")

session = requests.Session()
session.headers.update({"x-cg-pro-api-key": API_KEY, "accept": "application/json"})

results = []


def call(test, filename, path, params=None):
    """Make one API call, save the full response, and return the data (or None)."""
    if len(results) >= MAX_CALLS:
        sys.exit("Stopped: call limit reached.")
    if results:
        time.sleep(PAUSE_SECONDS)

    status, body, error = None, None, None
    try:
        response = session.get(BASE_URL + path, params=params, timeout=30)
        status = response.status_code
        text = response.text.replace(API_KEY, "[hidden]")
        try:
            body = json.loads(text)
        except ValueError:
            body = {"non_json_response": text[:2000]}
    except requests.RequestException as exc:
        error = type(exc).__name__

    record = {
        "test": test,
        "endpoint": path,
        "params": params or {},
        "status": status,
        "ok": status == 200 and bool(body),
        "file": f"{filename}.json",
    }
    results.append(record)
    (RAW / record["file"]).write_text(json.dumps(body, indent=2))

    print(f"\n[{test}] call {len(results)}: GET {path} {params or ''}")
    print(f"    status: {status or error} | worked: {'yes' if record['ok'] else 'no'}")
    if not record["ok"]:
        print(f"    response: {json.dumps(body)[:500]}")
        return None
    return body


def show(label, value):
    print(f"    {label}: {value}")


def all_keys(obj, prefix=""):
    """List every field name in a response, including nested ones."""
    keys = set()
    if isinstance(obj, dict):
        for key, value in obj.items():
            keys.add(prefix + key)
            keys |= all_keys(value, prefix + key + ".")
    elif isinstance(obj, list):
        for item in obj:
            keys |= all_keys(item, prefix)
    return keys


def check_ping():
    data = call("a", "a_ping", "/ping")
    if data:
        show("sample", data)


def check_categories():
    data = call("b", "b_categories_list", "/coins/categories/list")
    if not data:
        return
    words = ("stock", "tokenized", "equit", "xstock")
    matches = [
        c for c in data
        if any(w in (c["category_id"] + " " + c["name"]).lower() for w in words)
    ]
    show("total categories", len(data))
    show("related to tokenized stocks", len(matches))
    for c in matches:
        print(f"      - {c['category_id']}  ({c['name']})")


def check_markets():
    coins, page = [], 1
    while page <= 4:
        data = call("c", f"c_markets_xstocks_page{page}", "/coins/markets", {
            "vs_currency": "usd", "category": "xstocks-ecosystem",
            "per_page": 250, "page": page,
        })
        if not data:
            break
        coins += data
        if len(data) < 250:
            break
        page += 1
    if not coins:
        return coins

    table = pd.DataFrame(coins)
    volume = table["total_volume"].fillna(0)
    age_hours = (
        pd.Timestamp.now(tz="UTC") - pd.to_datetime(table["last_updated"], utc=True)
    ).dt.total_seconds() / 3600
    show("tokens returned", len(table))
    show("unique ids", table["id"].nunique())
    show("with a price", int(table["current_price"].notna().sum()))
    show("with 24h volume above 0", int((volume > 0).sum()))
    for floor in (1_000, 10_000, 100_000, 1_000_000):
        show(f"with 24h volume of ${floor:,} or more", int((volume >= floor).sum()))
    show("total 24h volume (USD)", f"{volume.sum():,.0f}")
    show("median 24h volume (USD)", f"{volume.median():,.0f}")
    show("price last updated over 1 hour ago", int((age_hours > 1).sum()))
    show("price last updated over 24 hours ago", int((age_hours > 24).sum()))
    columns = ["id", "symbol", "current_price", "total_volume", "last_updated"]
    print(table.sort_values("total_volume", ascending=False)[columns].head(10).to_string(index=False))
    return coins


def check_token(coins):
    by_symbol = {c["symbol"].lower(): c for c in coins}
    chosen = next((by_symbol[s] for s in PREFERRED_SYMBOLS if s in by_symbol), None)
    if not chosen:
        print("\n[d] Neither TSLAx nor NVDAx was in the category results.")
        return None

    detail = call("d", "d_coin_detail", f"/coins/{chosen['id']}", {
        "localization": "false", "tickers": "false",
        "community_data": "false", "developer_data": "false",
    })
    if not detail:
        return None
    address = (detail.get("platforms") or {}).get("solana")
    price = detail.get("market_data", {}).get("current_price", {}).get("usd")
    show("coin", f"{detail['id']} ({detail['symbol']}) - {detail['name']}")
    show("Solana address", address)
    show("CoinGecko price (USD)", price)
    show("last updated", detail.get("last_updated"))
    token = {
        "id": detail["id"], "symbol": detail["symbol"].lower(),
        "address": address, "price": price, "top_pool": None,
    }
    if not address:
        return token

    data = call("d", "d_solana_pools",
                f"/onchain/networks/solana/tokens/{address}/pools",
                {"include": "base_token,quote_token,dex"})
    if not data or not data.get("data"):
        return token

    names = {item["id"]: item["attributes"].get("name") for item in data.get("included", [])}
    rows = []
    for pool in data["data"]:
        info, links = pool["attributes"], pool["relationships"]
        is_base = links["base_token"]["data"]["id"] == f"solana_{address}"
        side = "base" if is_base else "quote"
        rows.append({
            "pool": info.get("name"),
            "dex": names.get(links["dex"]["data"]["id"]),
            "liquidity_usd": float(info.get("reserve_in_usd") or 0),
            "volume_24h_usd": float((info.get("volume_usd") or {}).get("h24") or 0),
            "token_price_usd": float(info.get(f"{side}_token_price_usd") or 0),
            "address": info.get("address"),
        })
    pools = pd.DataFrame(rows)
    show("pools on first page (maximum 20)", len(pools))
    show("total liquidity on this page (USD)", f"{pools['liquidity_usd'].sum():,.0f}")
    show("total 24h volume on this page (USD)", f"{pools['volume_24h_usd'].sum():,.0f}")
    show("pools with $10,000+ liquidity", int((pools["liquidity_usd"] >= 10_000).sum()))
    print(pools.drop(columns="address").to_string(index=False, float_format=lambda x: f"{x:,.2f}"))
    token["top_pool"] = pools.sort_values("liquidity_usd", ascending=False).iloc[0]["address"]
    return token


def check_rwa(token):
    rwa_list = call("e", "e_rwas_list", "/rwas/list")
    underlying = token["symbol"][:-1].upper() if token else "TSLA"
    rwa_id = None
    if rwa_list:
        show("RWAs listed", len(rwa_list))
        show("by type", pd.Series([r["asset_type"] for r in rwa_list]).value_counts().to_dict())
        match = [r for r in rwa_list
                 if r["symbol"].upper() == underlying and r["asset_type"] == "stock"]
        show(f"matches for {underlying}", match)
        rwa_id = match[0]["id"] if match else None

    markets = call("e", "e_rwas_markets_stocks", "/rwas/markets",
                   {"asset_type": "stock", "per_page": 250})
    if markets:
        show("tokenized stocks returned", len(markets))
        show("field names", sorted(all_keys(markets)))
        show("sample", next((m for m in markets if m["id"] == rwa_id), markets[0]))

    if rwa_id:
        detail = call("e", "e_rwas_detail", f"/rwas/{rwa_id}",
                      {"tokens": "true", "tokenized_market_data": "true"})
        if detail:
            show("field names", sorted(all_keys(detail)))
            data = detail.get("tokenized_market_data") or {}
            show("tokenized price (USD)", data.get("current_price"))
            show("last updated", data.get("last_updated"))
            for item in detail.get("tokens", []):
                issuer = (item.get("issuer_details") or {}).get("name")
                chains = sorted((item.get("platforms") or {}).keys())
                print(f"      - {item['id']} | issuer: {issuer} | chains: {chains}")
    return rwa_id


def describe_series(label, points, volumes):
    times = pd.to_datetime([p[0] for p in points], unit="ms", utc=True)
    gaps = times.to_series().diff().dt.total_seconds().dropna() / 3600
    show(f"{label} points", len(points))
    show("first", times.min())
    show("last", times.max())
    show("typical gap (hours)", round(gaps.median(), 2))
    show("largest gap (hours)", round(gaps.max(), 2))
    show("points with zero or missing volume", sum(1 for v in volumes if not v[1]))
    show("first 2 prices", points[:2])


def check_history(token):
    for interval in ("daily", "hourly"):
        data = call("f", f"f_history_{interval}", f"/coins/{token['id']}/market_chart",
                    {"vs_currency": "usd", "days": 90, "interval": interval})
        if data and data.get("prices"):
            describe_series(interval, data["prices"], data["total_volumes"])

    if not token["top_pool"]:
        return
    data = call("f", "f_pool_ohlcv_daily",
                f"/onchain/networks/solana/pools/{token['top_pool']}/ohlcv/day",
                {"limit": 90, "token": token["address"]})
    if data:
        candles = sorted(data["data"]["attributes"]["ohlcv_list"])
        show("daily candles from the most liquid pool", len(candles))
        if candles:
            show("first day", datetime.fromtimestamp(candles[0][0], timezone.utc).date())
            show("last day", datetime.fromtimestamp(candles[-1][0], timezone.utc).date())
            show("latest [time, open, high, low, close, volume]", candles[-1])


def check_underlying_price(rwa_id):
    data = call("g", "g_derivatives_underlyings", "/derivatives/underlyings",
                {"underlying_type": "rwa", "per_page": 250})
    if data:
        show("real-world assets returned", len(data))
        show("record for our stock", next((d for d in data if d["id"] == rwa_id), None))

    if not rwa_id:
        return
    data = call("h", "h_derivatives_tickers", "/derivatives",
                {"rwa_ids": rwa_id, "per_page": 100})
    if data:
        table = pd.DataFrame(data)
        show("derivative tickers", len(table))
        show("field names", list(table.columns))
        wanted = ["market", "symbol", "price", "index", "last_traded_at"]
        columns = [c for c in wanted if c in table.columns]
        print(table[columns].head(15).to_string(index=False))
        if "index" in table.columns:
            index = pd.to_numeric(table["index"], errors="coerce").dropna()
            show("'index' price: count / min / median / max",
                 (len(index), index.min(), index.median(), index.max()))


def main():
    RAW.mkdir(parents=True, exist_ok=True)
    started = datetime.now(timezone.utc)
    print("Run started:", started.astimezone(ZoneInfo("Africa/Lagos")).strftime("%d %b %Y %H:%M Lagos"))

    check_ping()
    check_categories()
    coins = check_markets()
    token = check_token(coins or [])
    rwa_id = check_rwa(token)
    if token:
        check_history(token)
    check_underlying_price(rwa_id)

    summary = {"started_utc": started.isoformat(), "calls": results}
    (RAW / "summary.json").write_text(json.dumps(summary, indent=2))
    print(f"\nDone. {len(results)} calls, {sum(r['ok'] for r in results)} worked.")


if __name__ == "__main__":
    main()
