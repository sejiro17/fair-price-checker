"""Steps 3 and 4: build the clean hourly files and the data quality report. Makes no API calls.

Run from the project folder:  .venv/bin/python scripts/build_clean.py
Reads data/raw/history/ and writes:
  data/clean/token_hourly.csv, data/clean/pool_hourly.csv, data_quality.md
Duplicates from overlapping windows are removed. Missing hours are NOT filled.
"""

import json
from datetime import datetime, timedelta, timezone
from zoneinfo import ZoneInfo

import pandas as pd

from cg import ERROR_LOG, HISTORY, ROOT, Client

CLEAN = ROOT / "data" / "clean"
REPORT = ROOT / "data_quality.md"
NEW_YORK = ZoneInfo("America/New_York")
JUMP_LIMIT = 0.15
UNUSABLE_POOLS = {"PFE"}  # biggest Solana pool is too small for its candles to mean much
HOUR = pd.Timedelta(hours=1)


def load_token(coin, cutoff):
    frames = []
    for f in sorted((HISTORY / coin["coin_id"]).glob("token_*.json")):
        prices = json.loads(f.read_text()).get("prices") or []
        frames.append(pd.DataFrame(prices, columns=["ms", "price_usd"]))
    raw = pd.concat(frames, ignore_index=True) if frames else pd.DataFrame(columns=["ms", "price_usd"])
    raw["timestamp_utc"] = pd.to_datetime(raw["ms"], unit="ms", utc=True)
    off_hour = raw["timestamp_utc"] != raw["timestamp_utc"].dt.floor("h")
    after = raw["timestamp_utc"] >= cutoff
    kept = raw[~off_hour & ~after]
    return kept[["timestamp_utc", "price_usd"]], {"raw_rows": len(raw), "off_hour": int(off_hour.sum()),
                                                 "at_or_after_cutoff": int((after & ~off_hour).sum())}


def load_pool(coin, cutoff):
    rows = []
    for f in sorted((HISTORY / coin["coin_id"]).glob(f"pool_{coin['pool_address']}_before_*.json")):
        rows += json.loads(f.read_text())["data"]["attributes"]["ohlcv_list"]
    raw = pd.DataFrame(rows, columns=["s", "open", "high", "low", "close", "volume_usd"])
    raw["timestamp_utc"] = pd.to_datetime(raw["s"], unit="s", utc=True)
    after = raw["timestamp_utc"] >= cutoff
    kept = raw[~after]
    return kept[["timestamp_utc", "open", "high", "low", "close", "volume_usd"]], {
        "raw_rows": len(raw), "at_or_after_cutoff": int(after.sum())}


def dedupe(df, value_cols):
    """Drop repeated hours. Also count repeats whose values disagree."""
    dupes = df.duplicated("timestamp_utc", keep=False)
    conflicting = int((df[dupes].groupby("timestamp_utc")[value_cols].nunique() > 1).any(axis=1).sum())
    clean = df.drop_duplicates("timestamp_utc").sort_values("timestamp_utc").reset_index(drop=True)
    return clean, len(df) - len(clean), conflicting


def weekends(timestamps):
    """Weekends with every hour present from Friday's 16:00 New York close to the hour of Monday's 09:30 open."""
    if timestamps.empty:
        return 0, 0
    present = set(timestamps)
    first, last = timestamps.min(), timestamps.max()
    day = first.normalize().tz_convert(None).date()
    day += timedelta(days=(4 - day.weekday()) % 7)  # first Friday
    in_range = complete = 0
    while True:
        close = pd.Timestamp(datetime(day.year, day.month, day.day, 16, tzinfo=NEW_YORK)).tz_convert("UTC")
        monday = day + timedelta(days=3)
        open_hour = pd.Timestamp(datetime(monday.year, monday.month, monday.day, 9, 30, tzinfo=NEW_YORK)) \
            .tz_convert("UTC").floor("h")
        if open_hour > last:
            break
        if close >= first:
            in_range += 1
            complete += all(t in present for t in pd.date_range(close, open_hour, freq="h"))
        day += timedelta(days=7)
    return complete, in_range


def jumps(df, col):
    """Moves above JUMP_LIMIT between consecutive rows, with the hours between them.

    'returned' is True when the next row, one hour later, is back within 5% of the value before the jump
    (a one-hour spike rather than a lasting change such as a split).
    """
    gap = df["timestamp_utc"].diff() / HOUR
    prev, nxt = df[col].shift(), df[col].shift(-1)
    next_gap = (df["timestamp_utc"].shift(-1) - df["timestamp_utc"]) / HOUR
    change = df[col] / prev - 1
    returned = (next_gap == 1) & ((nxt / prev - 1).abs() < 0.05)
    hits = df.assign(prev=prev, change=change, gap_hours=gap, returned=returned)[change.abs() > JUMP_LIMIT]
    return hits[["timestamp_utc", "prev", col, "change", "gap_hours", "returned"]].rename(columns={col: "value"})


def long_gaps(ts, hours=24):
    gap = ts.diff() / HOUR
    big = gap[gap > hours]
    return len(big), (0 if big.empty else int(big.max())), (None if big.empty else ts[big.idxmax()])


def missing_hours(ts):
    return 0 if ts.empty else int((ts.max() - ts.min()) / HOUR) + 1 - len(ts)


def fmt_time(t):
    return "" if pd.isna(t) else t.strftime("%Y-%m-%d %H:%M")


def main():
    selection = json.loads((HISTORY / "selection.json").read_text())
    cutoff = pd.Timestamp(json.loads((HISTORY / "_cutoff.json").read_text())["cutoff_utc"])
    CLEAN.mkdir(parents=True, exist_ok=True)
    token_out, pool_out, token_q, pool_q, flags = [], [], [], [], []

    for coin in selection["chosen"]:
        ids = {"coin_id": coin["coin_id"], "token_symbol": coin["token_symbol"],
               "stock_ticker": coin["stock_ticker"], "asset_type": coin["asset_type"]}

        tok, tok_info = load_token(coin, cutoff)
        tok, tok_dupes, tok_conflicts = dedupe(tok, ["price_usd"])
        done, possible = weekends(tok["timestamp_utc"])
        token_q.append({**ids, "first": tok["timestamp_utc"].min(), "last": tok["timestamp_utc"].max(),
                        "rows": len(tok), "missing": missing_hours(tok["timestamp_utc"]),
                        "dupes": tok_dupes, "conflicts": tok_conflicts, "weekends": f"{done} / {possible}",
                        "dropped": tok_info["off_hour"] + tok_info["at_or_after_cutoff"],
                        "long_gaps": long_gaps(tok["timestamp_utc"]),
                        "bad_values": int((tok["price_usd"].isna() | (tok["price_usd"] <= 0)).sum())})
        for _, j in jumps(tok, "price_usd").iterrows():
            flags.append({"token": coin["token_symbol"], "source": "token", **j.to_dict()})
        token_out.append(tok.assign(**ids))

        pool, pool_info = load_pool(coin, cutoff)
        pool, pool_dupes, pool_conflicts = dedupe(pool, ["open", "high", "low", "close", "volume_usd"])
        done, possible = weekends(pool["timestamp_utc"])
        inconsistent = int(((pool["high"] < pool[["open", "close"]].max(axis=1)) |
                            (pool["low"] > pool[["open", "close"]].min(axis=1))).sum())
        pool_q.append({**ids, "pool": coin["pool_name"], "liquidity": coin["pool_liquidity_usd"],
                       "created": coin["pool_created_at"][:16].replace("T", " "),
                       "first": pool["timestamp_utc"].min(), "last": pool["timestamp_utc"].max(),
                       "rows": len(pool), "missing": missing_hours(pool["timestamp_utc"]),
                       "dupes": pool_dupes, "conflicts": pool_conflicts, "weekends": f"{done} / {possible}",
                       "dropped": pool_info["at_or_after_cutoff"], "ohlc_inconsistent": inconsistent,
                       "bad_values": int((pool[["open", "high", "low", "close"]] <= 0).any(axis=1).sum()),
                       "usable": "No" if coin["stock_ticker"] in UNUSABLE_POOLS else "Yes"})
        for _, j in jumps(pool, "close").iterrows():
            flags.append({"token": coin["token_symbol"], "source": "pool close", **j.to_dict()})
        pool_out.append(pool.assign(coin_id=coin["coin_id"], pool_address=coin["pool_address"],
                                    asset_type=coin["asset_type"]))

    tokens = pd.concat(token_out, ignore_index=True)
    pools = pd.concat(pool_out, ignore_index=True)
    for df in (tokens, pools):
        df["timestamp_utc"] = df["timestamp_utc"].dt.strftime("%Y-%m-%dT%H:%M:%SZ")
    tokens[["timestamp_utc", "coin_id", "token_symbol", "stock_ticker", "price_usd", "asset_type"]] \
        .to_csv(CLEAN / "token_hourly.csv", index=False)
    pools[["timestamp_utc", "coin_id", "pool_address", "open", "high", "low", "close", "volume_usd", "asset_type"]] \
        .to_csv(CLEAN / "pool_hourly.csv", index=False)

    write_report(selection, cutoff, token_q, pool_q, flags, len(tokens), len(pools))
    print(f"token_hourly.csv: {len(tokens)} rows | pool_hourly.csv: {len(pools)} rows | flags: {len(flags)}")


def write_report(selection, cutoff, token_q, pool_q, flags, token_rows, pool_rows):
    built = datetime.now(timezone.utc)
    errors = ERROR_LOG.read_text().strip().splitlines() if ERROR_LOG.exists() else []
    L = [
        "# Data quality: hourly price history",
        "",
        f"Built {built:%d %b %Y %H:%M} UTC ({built.astimezone(ZoneInfo('Africa/Lagos')):%H:%M} Lagos) "
        f"from the raw responses in `data/raw/history/`. Data runs up to the cutoff hour, "
        f"{cutoff:%d %b %Y %H:%M} UTC (rows at or after it are left out because that hour was not finished).",
        "",
        f"- Tokens: {len(selection['chosen'])} ({sum(c['asset_type'] == 'stock' for c in selection['chosen'])} stocks, "
        f"{sum(c['asset_type'] == 'etf' for c in selection['chosen'])} ETFs). Stocks are the top 15 xStocks with a Solana "
        f"address by 24h volume at {selection['volume_as_of'][:16].replace('T', ' ')} UTC, excluding "
        f"{', '.join(selection['excluded_tickers'])}.",
        f"- Clean files: `data/clean/token_hourly.csv` ({token_rows:,} rows), "
        f"`data/clean/pool_hourly.csv` ({pool_rows:,} rows). Not in git.",
        f"- API calls used in total for this download, including lookups: {Client.calls_used()} (cap 400).",
        f"- Calls that failed twice and were skipped: {len(errors)}.",
        "",
        "## Definitions",
        "",
        "- **Missing hours:** hours between the first and last row with no row. They are not filled.",
        "- **Duplicates removed:** repeated hours where download windows or pages overlap. "
        "\"Conflicting\" counts repeats whose values differed (the first one is kept).",
        "- **Dropped:** token points not on the hour (for example a live price), and rows at or after the cutoff.",
        "- **Complete weekends:** weekends with a row for every hour from Friday's 16:00 New York close "
        "to the hour of Monday's 09:30 open, shown as complete / weekends inside the data's date range.",
        "",
        "## Token price (all chains, from `/coins/{id}/market_chart/range`)",
        "",
        "| Token | Ticker | Type | First (UTC) | Last (UTC) | Rows | Missing hours | Duplicates removed (conflicting) | Dropped | Complete weekends |",
        "|---|---|---|---|---|---:|---:|---:|---:|---:|",
    ]
    for q in token_q:
        L.append(f"| {q['token_symbol']} | {q['stock_ticker']} | {q['asset_type']} | {fmt_time(q['first'])} | "
                 f"{fmt_time(q['last'])} | {q['rows']:,} | {q['missing']:,} | {q['dupes']} ({q['conflicts']}) | "
                 f"{q['dropped']} | {q['weekends']} |")
    L += [
        "",
        "## Biggest Solana pool (hourly candles, from the onchain OHLCV endpoint)",
        "",
        "Hours with no trades have no candle, so missing hours here mostly mean no trading, not lost data. "
        "Liquidity is as of the pool lookup on 1 Dec 2026.",
        "",
        "| Token | Pool | Liquidity (USD) | Pool created (UTC) | First (UTC) | Last (UTC) | Rows | Missing hours | Duplicates removed (conflicting) | Complete weekends | Usable |",
        "|---|---|---:|---|---|---|---:|---:|---:|---:|---|",
    ]
    for q in pool_q:
        L.append(f"| {q['token_symbol']} | {q['pool']} | {q['liquidity']:,} | {q['created']} | {fmt_time(q['first'])} | "
                 f"{fmt_time(q['last'])} | {q['rows']:,} | {q['missing']:,} | {q['dupes']} ({q['conflicts']}) | "
                 f"{q['weekends']} | {q['usable']} |")

    L += ["", "## Things that look strange", ""]
    for q in pool_q:
        if q["usable"] == "No":
            L.append(f"- **{q['token_symbol']} pool data is unusable.** Its biggest Solana pool ({q['pool']}) "
                     f"held ${q['liquidity']:,} of liquidity, so its candles reflect very few trades. "
                     f"Use the token price only.")
    thin = [q for q in pool_q if q["usable"] == "Yes" and q["liquidity"] < 50_000]
    for q in thin:
        L.append(f"- {q['token_symbol']}: biggest Solana pool held only ${q['liquidity']:,} of liquidity.")
    late = [q for q in pool_q if not pd.isna(q["first"]) and q["first"] - token_by(token_q, q)["first"] > pd.Timedelta(days=30)]
    if late:
        L.append("- Pool history starts well after token history for: "
                 + ", ".join(f"{q['token_symbol']} (pool from {q['created'][:10]})" for q in late)
                 + ". The biggest pool today is newer than the token; older pools were not downloaded.")
    for kind, key in (("token", "bad_values"), ("pool", "bad_values"), ("pool", "ohlc_inconsistent")):
        rows = token_q if kind == "token" else pool_q
        hits = [f"{q['token_symbol']} ({q[key]})" for q in rows if q[key]]
        if hits:
            label = "zero, negative or empty prices" if key == "bad_values" else "candles where high/low do not contain open/close"
            L.append(f"- {kind.capitalize()} {label}: " + ", ".join(hits) + ".")
    conflicts = [f"{q['token_symbol']} token ({q['conflicts']})" for q in token_q if q["conflicts"]] + \
                [f"{q['token_symbol']} pool ({q['conflicts']})" for q in pool_q if q["conflicts"]]
    if conflicts:
        L.append("- Overlapping downloads disagreed for the same hour: " + ", ".join(conflicts) + ".")
    gappy = [q for q in token_q if q["long_gaps"][0]]
    if gappy:
        L.append("- Token price gaps longer than 24 hours: " + "; ".join(
            f"{q['token_symbol']} {q['long_gaps'][0]} {'gap' if q['long_gaps'][0] == 1 else 'gaps'}, "
            f"longest {q['long_gaps'][1]:,} hours (about {q['long_gaps'][1] / 24:.1f} days) "
            f"ending {fmt_time(q['long_gaps'][2])}" for q in gappy) + ".")
    stale = [q for q in pool_q if not pd.isna(q["last"]) and cutoff - q["last"] > pd.Timedelta(hours=24)]
    for q in stale:
        L.append(f"- {q['token_symbol']} pool: last candle {fmt_time(q['last'])} UTC, so no trades recorded since then.")

    L += ["", f"### Moves above {JUMP_LIMIT:.0%} between consecutive rows", "",
          "These could be stock splits, data errors or real moves. \"Gap\" is the hours between the two rows; "
          "1 means a move within one hour. \"Returned next hour\" means the next hour's value was back within 5% "
          "of the value before the jump. A split would not return.", ""]
    if flags:
        summary = pd.DataFrame(flags).assign(one_hour=lambda d: d["gap_hours"] == 1)
        L += ["| Token | Source | Moves | Within one hour | Returned next hour |", "|---|---|---:|---:|---:|"]
        for (token, source), g in summary.groupby(["token", "source"]):
            L.append(f"| {token} | {source} | {len(g)} | {int(g['one_hour'].sum())} | {int(g['returned'].sum())} |")
        table_head = ["| Token | Source | Time (UTC) | From | To | Change | Gap (hours) | Returned next hour |",
                      "|---|---|---|---:|---:|---:|---:|---|"]

        def rows(source_filter):
            out = []
            for f in sorted(flags, key=lambda f: (f["token"], f["timestamp_utc"])):
                if source_filter(f["source"]):
                    out.append(f"| {f['token']} | {f['source']} | {fmt_time(f['timestamp_utc'])} | {f['prev']:,.4f} | "
                               f"{f['value']:,.4f} | {f['change']:+.1%} | {f['gap_hours']:g} | "
                               f"{'Yes' if f['returned'] else 'No'} |")
            return out
        L += ["", "**Token price moves (all):**", ""] + table_head + rows(lambda s: s == "token")
        pool_rows = rows(lambda s: s != "token")
        L += ["", "<details>", f"<summary>Pool close moves (all {len(pool_rows)})</summary>", ""] + table_head + pool_rows \
            + ["", "</details>"]
    else:
        L.append("None found.")

    L += ["", "## Failed calls", ""]
    L += [f"- `{e}`" for e in errors] if errors else ["None."]
    L += [
        "",
        "## Limits",
        "",
        "- The token price combines all chains, not only Solana.",
        "- Weekend counts use the regular 16:00 close and 09:30 open. They do not adjust for US market holidays "
        "or early closes.",
        "- Volume ranking is a single 24h snapshot across all chains.",
        "- \"Biggest pool\" is the pool with the most liquidity on 1 Dec 2026, among the first 20 pools CoinGecko returned.",
    ]
    REPORT.write_text("\n".join(L) + "\n")


def token_by(token_q, q):
    return next(t for t in token_q if t["coin_id"] == q["coin_id"])


if __name__ == "__main__":
    main()
