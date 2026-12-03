"""Validate the token reference prices against official daily prices. Makes no API calls.

Run from the project folder:  .venv/bin/python scripts/validate_reference.py

Reads the official daily CSVs in data/validation/ (private, never committed, never shown in the app),
data/clean/token_hourly.csv and the full weekend panel (data/panels/, with token prices). Prints results only; writes no files.
Raw official prices are never printed, only errors in % and dates.

Checks:
  0. Cleaning: $ signs, date parsing, overnight jumps over 30% (possible unadjusted splits),
     and the official trading days vs our market calendar.
  1. CLOSE: token price at the official close hour (F rules) vs the official close.
  2. OPEN:  token price at 10:00 New York (M rules, 30 minutes after the open) vs the official open.
  3. ROBUSTNESS: Primary 2 drop-side seller shortfall with token F and M vs official close and open.
Pass rule (fixed before results): overall median absolute close error < 0.25% and 95th percentile < 1.0%.
"""

import sys
from datetime import date
from pathlib import Path

import numpy as np
import pandas as pd

sys.path.insert(0, str(Path(__file__).resolve().parent))
from panels import load_weekend_panel  # noqa: E402
from weekend_analysis import EARLY_CLOSES, NEW_YORK, trading, utc  # noqa: E402
from weekend_analysis_v2_1 import OVERPAY_MIN, bootstrap  # noqa: E402

ROOT = Path(__file__).resolve().parents[1]
VALIDATION = ROOT / "data" / "validation"
TICKERS = ["TSLA", "NVDA", "AAPL", "MSTR", "SPY"]
JUMP = 0.30
PASS_MEDIAN, PASS_P95 = 0.0025, 0.010
DATE_FORMATS = ["%m/%d/%Y", "%Y-%m-%d", "%m/%d/%y"]


def parse_dates(s):
    """Try each known format; every row must parse with exactly one, else stop."""
    out = pd.Series(pd.NaT, index=s.index)
    for fmt in DATE_FORMATS:
        got = pd.to_datetime(s.where(out.isna()), format=fmt, errors="coerce")
        out = out.fillna(got)
    bad = s[out.isna()]
    if len(bad):
        raise ValueError(f"{len(bad)} dates could not be parsed, e.g. {bad.iloc[0]!r}")
    return out.dt.date


def load_official(ticker):
    raw = pd.read_csv(VALIDATION / f"{ticker}.csv", dtype=str)
    raw.columns = [c.strip().lower().replace("/last", "") for c in raw.columns]
    df = pd.DataFrame({"date": parse_dates(raw["date"].str.strip())})
    for col in ("open", "close"):
        df[col] = pd.to_numeric(raw[col].str.replace(r"[$,\s]", "", regex=True), errors="raise")
    if df["date"].duplicated().any():
        raise ValueError(f"{ticker}: duplicate dates")
    if (df[["open", "close"]] <= 0).any().any():
        raise ValueError(f"{ticker}: non-positive price")
    return df.sort_values("date").reset_index(drop=True)


def jump_scan(ticker, df):
    """Overnight jumps over 30%: close to next open, and close to next close."""
    prev = df["close"].shift()
    found = []
    for kind, ratio in (("close->open", df["open"] / prev - 1), ("close->close", df["close"] / prev - 1)):
        for i in np.flatnonzero(ratio.abs() > JUMP):
            found.append(f"{ticker} {df['date'][i]} {kind} {ratio[i]:+.1%}")
    return found


def calendar_check(ticker, df, start, end):
    official = set(df.loc[(df["date"] >= start) & (df["date"] <= end), "date"])
    ours = {d.date() for d in pd.date_range(start, end) if trading(d.date())}
    return sorted(official - ours), sorted(ours - official)


def compare(official, tokens, ticker, col):
    """Token price at the close hour (col='close') or at 10:00 NY (col='open') vs official."""
    tok = tokens[tokens["stock_ticker"] == ticker].set_index("timestamp_utc")
    rows = []
    for r in official.itertuples(index=False):
        hour = (13 if r.date in EARLY_CLOSES else 16) if col == "close" else 10
        t = utc(r.date, hour)
        if t not in tok.index:
            rows.append({"date": r.date, "status": "missing"})
            continue
        p = tok.loc[t]
        status = "spike" if p["is_spike"] else "burn-in" if p["in_burn_in"] else "used"
        rows.append({"date": r.date, "status": status, "err": p["price_usd"] / getattr(r, col) - 1})
    return pd.DataFrame(rows)


def summarise(label, d):
    a = d["err"].abs()
    return {"asset": label, "days": len(d), "median_abs_%": 100 * a.median(),
            "p95_abs_%": 100 * np.percentile(a, 95), "mean_signed_%": 100 * d["err"].mean()}


def worst(d, k=5):
    w = d.loc[d["err"].abs().sort_values(ascending=False).index[:k]]
    return ", ".join(f"{r.date} ({100 * r.err:+.2f}%)" for r in w.itertuples())


def price_check(name, official, tokens, col):
    print(f"\n== {name} CHECK ({'official close' if col == 'close' else 'official open vs token at 10:00 NY'})")
    per, pooled, skipped = [], [], {}
    for tk in TICKERS:
        c = compare(official[tk], tokens, tk, col)
        skipped[tk] = c.loc[c["status"] != "used", "status"].value_counts().to_dict()
        used = c[c["status"] == "used"].copy()
        used["ticker"] = tk
        pooled.append(used)
        per.append(summarise(tk, used))
    allrows = pd.concat(pooled)
    per.append(summarise("ALL (pooled asset-days)", allrows))
    print(pd.DataFrame(per).round(3).to_string(index=False))
    print("Days skipped (token missing / spike / burn-in):", skipped)
    print("Worst 5 days (token vs official, signed):")
    for tk, d in zip(TICKERS, pooled):
        print(f"  {tk}: {worst(d)}")
    return allrows


def shortfall_check(official, panel):
    print("\n== ROBUSTNESS: Primary 2 drop-side seller shortfall, token F/M vs official close/open")
    p = panel[panel["included"] & panel["stock_ticker"].isin(TICKERS)].copy()
    p["F_date"] = pd.to_datetime(p["F_time"]).dt.tz_convert(NEW_YORK).dt.date
    p["M_date"] = pd.to_datetime(p["M_time"]).dt.tz_convert(NEW_YORK).dt.date
    close = {(tk, d): v for tk, df in official.items() for d, v in zip(df["date"], df["close"])}
    opn = {(tk, d): v for tk, df in official.items() for d, v in zip(df["date"], df["open"])}
    p["F_off"] = [close.get(k, np.nan) for k in zip(p["stock_ticker"], p["F_date"])]
    p["M_off"] = [opn.get(k, np.nan) for k in zip(p["stock_ticker"], p["M_date"])]
    missing = p[["F_off", "M_off"]].isna().any(axis=1)
    print(f"Included asset-weekends for these 5: {len(p)}; without an official price: {int(missing.sum())}")
    p = p[~missing]
    p["m_off"] = p["W"] / p["F_off"] - 1
    p["g_off"] = p["M_off"] / p["F_off"] - 1
    p["t"] = np.where(p["asset_type"] == "etf", OVERPAY_MIN["etfs"], OVERPAY_MIN["stocks"])

    groups = {"4 stocks (m <= -1%)": p[p["asset_type"] == "stock"],
              "SPY (m <= -0.5%)": p[p["stock_ticker"] == "SPY"],
              "all 5 (own thresholds)": p}
    rows = []
    for name, d in groups.items():
        tok = d[d["m"] <= -d["t"]]
        off = d[d["m_off"] <= -d["t"]].assign(m=lambda x: x["m_off"], g=lambda x: x["g_off"])
        same = tok.assign(m=lambda x: x["m_off"], g=lambda x: x["g_off"])
        for version, s in (("token F, M", tok), ("official close, open", off),
                           ("official, same weekends as token", same)):
            r = bootstrap(s.reset_index(drop=True), "undersell_down")
            rows.append({"group": name, "version": version, "shortfall_%": 100 * r["estimate"],
                         "ci_low_%": 100 * r["ci_low"], "ci_high_%": 100 * r["ci_high"],
                         "excl_0": r["excludes_0"], "n": r["n_asset_weekends"], "weekends": r["n_weekends"],
                         "too_small": r["too_small"]})
        moved_in = len(set(off.index) - set(tok.index))
        moved_out = len(set(tok.index) - set(off.index))
        print(f"{name}: official m adds {moved_in} and drops {moved_out} asset-weekends vs token m")
    out = pd.DataFrame(rows)
    print(out.round(3).to_string(index=False))

    # Reconcile with the frozen results: the token version for the 4 stocks must match drop_side_per_stock.csv.
    frozen = pd.read_csv(ROOT / "results" / "freeze" / "drop_side_per_stock.csv")
    frozen = frozen[frozen["token_symbol"].isin([f"{t}x" for t in TICKERS])]
    n = frozen["n_asset_weekends"].sum()
    avg = (frozen["n_asset_weekends"] * frozen["average_shortfall"]).sum() / n
    tok4 = out.iloc[0]
    ok = tok4["n"] == n and abs(tok4["shortfall_%"] - 100 * avg) < 1e-9
    print(f"Reconciliation with results/freeze (4 stocks): frozen n={n}, avg={100 * avg:.4f}% -> {'OK' if ok else 'MISMATCH'}")


def main():
    tokens = pd.read_csv(ROOT / "data" / "clean" / "token_hourly.csv", parse_dates=["timestamp_utc"])
    panel = load_weekend_panel(prices=True)
    start = tokens["timestamp_utc"].min().date()
    end = date(2026, 11, 30)  # last full trading day inside the token data (ends 1 Dec 2026 18:00 UTC)

    print("== CLEANING")
    official = {}
    for tk in TICKERS:
        df = load_official(tk)
        official[tk] = df[(df["date"] >= start) & (df["date"] <= end)].reset_index(drop=True)
        jumps = jump_scan(tk, df)
        extra, gone = calendar_check(tk, df, start, end)
        print(f"{tk}: {len(df)} rows, {df['date'].min()} to {df['date'].max()}; in overlap {len(official[tk])}; "
              f"jumps >30%: {jumps or 'none'}; official days we call closed: {extra or 'none'}; "
              f"our trading days missing from official: {gone or 'none'}")

    closes = price_check("CLOSE", official, tokens, "close")
    price_check("OPEN", official, tokens, "open")

    a = closes["err"].abs()
    med, p95 = a.median(), np.percentile(a, 95)
    verdict = "VALIDATED" if med < PASS_MEDIAN and p95 < PASS_P95 else "NOT VALIDATED"
    print(f"\n== PASS RULE: median {100 * med:.3f}% (< 0.25%?), p95 {100 * p95:.3f}% (< 1.0%?) -> {verdict}")

    shortfall_check(official, panel)


if __name__ == "__main__":
    main()
