"""Weekend analysis v1, as written in analysis_plan.md. Makes no API calls.

Run from the project folder:  .venv/bin/python scripts/weekend_analysis.py
Reads data/clean/token_hourly.csv and writes the weekend panel (full, with prices, to data/panels/; a public copy
with percentages only to results/weekend_panel.csv),
results/metrics.csv and results/hit_rate_by_bucket.csv.
"""

from datetime import date, datetime, time, timedelta
import sys
from pathlib import Path
from zoneinfo import ZoneInfo

import numpy as np
import pandas as pd

sys.path.insert(0, str(Path(__file__).resolve().parent))
from panels import WEEKEND_FULL, WEEKEND_PUBLIC, write_panel  # noqa: E402

ROOT = Path(__file__).resolve().parents[1]
RESULTS = ROOT / "results"
NEW_YORK = ZoneInfo("America/New_York")

EXCLUDED_TICKERS = {"PFE"}
HOLIDAYS = {date(2025, 7, 4), date(2025, 9, 1), date(2025, 11, 27), date(2025, 12, 25),
            date(2026, 1, 1), date(2026, 1, 19), date(2026, 2, 16), date(2026, 4, 3), date(2026, 5, 25),
            date(2026, 6, 19), date(2026, 7, 3), date(2026, 9, 7), date(2026, 11, 26), date(2026, 12, 25)}
EARLY_CLOSES = {date(2025, 11, 28), date(2025, 12, 24), date(2026, 11, 27), date(2026, 12, 24)}
TEST_FROM = date(2026, 8, 1)  # Saturdays on or after this date are the test set
BUCKETS = [(0, 0.005, "under 0.5%"), (0.005, 0.01, "0.5% to 1%"), (0.01, 0.02, "1% to 2%"), (0.02, np.inf, "2% or more")]
RESAMPLES = 5000
SEED = 20261201
MIN_ROWS, MIN_WEEKENDS = 30, 8


def utc(day, hour, minute=0, tz=NEW_YORK):
    return pd.Timestamp(datetime.combine(day, time(hour, minute), tzinfo=tz)).tz_convert("UTC")


def trading(day):
    return day.weekday() < 5 and day not in HOLIDAYS


def weekend_times(saturday):
    """F, W, M and checkpoint times for the weekend starting on this Saturday."""
    before = saturday - timedelta(days=1)
    while not trading(before):
        before -= timedelta(days=1)
    after = saturday + timedelta(days=2)
    while not trading(after):
        after += timedelta(days=1)
    sunday = saturday + timedelta(days=1)
    return {
        "F_time": utc(before, 13 if before in EARLY_CLOSES else 16),
        "W_time": utc(sunday, 20, tz=ZoneInfo("UTC")),
        "M_time": utc(after, 10),
        "sat12_time": utc(saturday, 12, tz=ZoneInfo("UTC")),
        "sun12_time": utc(sunday, 12, tz=ZoneInfo("UTC")),
        "long_weekend": not trading(saturday - timedelta(days=1)) or not trading(saturday + timedelta(days=2)),
        "early_close": before in EARLY_CLOSES,
    }


def build_panel(tokens):
    lookup = {(r.coin_id, r.timestamp_utc): (r.price_usd, r.is_spike, r.in_burn_in)
              for r in tokens.itertuples(index=False)}
    first_sat = tokens["timestamp_utc"].min().date()
    first_sat += timedelta(days=(5 - first_sat.weekday()) % 7)
    end = tokens["timestamp_utc"].max()
    assets = tokens.drop_duplicates("coin_id")[["coin_id", "token_symbol", "stock_ticker", "asset_type"]]

    rows, saturday = [], first_sat
    while True:
        t = weekend_times(saturday)
        if t["M_time"] > end:
            break
        for a in assets.itertuples(index=False):
            row = {"saturday": saturday, **a._asdict(), **t,
                   "set": "test" if saturday >= TEST_FROM else "discovery"}
            reasons = []
            for key in ("F", "W", "M"):
                price, spike, burn = lookup.get((a.coin_id, t[f"{key}_time"]), (np.nan, False, False))
                row[key] = price
                if np.isnan(price):
                    reasons.append(f"{key} missing")
                elif spike:
                    reasons.append(f"{key} spike")
                elif burn:
                    reasons.append(f"{key} in burn-in")
            for key in ("sat12", "sun12"):
                row[key] = lookup.get((a.coin_id, t[f"{key}_time"]), (np.nan,))[0]
            if a.stock_ticker in EXCLUDED_TICKERS:
                reasons = ["asset excluded"]
            row["m"] = row["W"] / row["F"] - 1
            row["g"] = row["M"] / row["F"] - 1
            row["included"] = not reasons
            row["exclude_reason"] = "; ".join(reasons)
            rows.append(row)
        saturday += timedelta(days=7)
    return pd.DataFrame(rows)


def stats(m, g):
    """All metrics for one sample of asset-weekends."""
    out = {"hit_rate": np.mean(m * g > 0)}
    var = np.var(m)
    out["slope_b"] = np.cov(m, g, bias=True)[0, 1] / var if var > 0 else np.nan
    big = np.abs(m) >= 0.005
    out["median_g_over_m"] = np.median(g[big] / m[big]) if big.any() else np.nan
    out["monday_up_rate"] = np.mean(g > 0)
    out["chance_hit_rate"] = np.mean(m > 0) * np.mean(g > 0) + np.mean(m < 0) * np.mean(g < 0)
    out["hit_minus_chance"] = out["hit_rate"] - out["chance_hit_rate"]
    return out


def bootstrap(df):
    """Estimates and 95% intervals, resampling whole weekends."""
    m, g = df["m"].to_numpy(), df["g"].to_numpy()
    estimate = stats(m, g)
    groups = [np.flatnonzero(df["saturday"].to_numpy() == s) for s in df["saturday"].unique()]
    rng = np.random.default_rng(SEED)
    draws = {k: [] for k in estimate}
    for _ in range(RESAMPLES):
        idx = np.concatenate([groups[i] for i in rng.integers(0, len(groups), len(groups))])
        for k, v in stats(m[idx], g[idx]).items():
            draws[k].append(v)
    n, weekends = len(df), len(groups)
    small = n < MIN_ROWS or weekends < MIN_WEEKENDS
    return [{"metric": k, "estimate": v, "ci_low": np.nanpercentile(draws[k], 2.5),
             "ci_high": np.nanpercentile(draws[k], 97.5), "n_asset_weekends": n, "n_weekends": weekends,
             "too_small": small} for k, v in estimate.items()]


def main():
    tokens = pd.read_csv(ROOT / "data" / "clean" / "token_hourly.csv", parse_dates=["timestamp_utc"])
    panel = build_panel(tokens)
    RESULTS.mkdir(exist_ok=True)
    write_panel(panel, WEEKEND_FULL, WEEKEND_PUBLIC)
    used = panel[panel["included"]]

    groups = {
        "all": used,
        "stocks": used[used["asset_type"] == "stock"],
        "etfs": used[used["asset_type"] == "etf"],
        "normal weekends": used[~used["long_weekend"]],
        "long weekends": used[used["long_weekend"]],
        "discovery": used[used["set"] == "discovery"],
        "test": used[used["set"] == "test"],
    }
    metrics = [{"group": name, **r} for name, df in groups.items() for r in bootstrap(df)]
    pd.DataFrame(metrics).to_csv(RESULTS / "metrics.csv", index=False)

    buckets = []
    for name in ("all", "discovery", "test"):
        df = groups[name]
        for lo, hi, label in BUCKETS:
            part = df[(df["m"].abs() >= lo) & (df["m"].abs() < hi)]
            hit = next(r for r in bootstrap(part) if r["metric"] == "hit_rate") if len(part) else None
            buckets.append({"group": name, "move_size": label,
                            **({k: hit[k] for k in ("estimate", "ci_low", "ci_high", "n_asset_weekends",
                                                    "n_weekends", "too_small")} if hit else {"n_asset_weekends": 0})})
    pd.DataFrame(buckets).to_csv(RESULTS / "hit_rate_by_bucket.csv", index=False)

    print(f"Asset-weekends: {len(panel)} | included: {len(used)} | weekends used: {used['saturday'].nunique()}")
    print(panel.loc[~panel["included"], "exclude_reason"].value_counts().to_string())


if __name__ == "__main__":
    main()
