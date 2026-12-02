"""Sensitivity check for data_check_nov2026.md. Makes no API calls and writes no files: it prints only.

Run from the project folder:  .venv/bin/python scripts/data_check_nov2026.py
Recomputes the published primary figures with the frozen functions (same bootstrap, seed and thresholds as
weekend_analysis_v2_1.py and weeknight_analysis.py) on the committed panels, with chosen asset-weekends or
asset-nights left out. This is not a new test: the measures, samples and intervals are the pre-registered ones.
The "current" scenario must reproduce the published numbers exactly, or the script stops.
"""

import sys
from datetime import timedelta
from pathlib import Path

import numpy as np
import pandas as pd

sys.path.insert(0, str(Path(__file__).resolve().parent))
from weekend_analysis_v2_1 import FADE_MIN, OVERPAY_MIN, bootstrap  # noqa: E402
from weeknight_analysis import boot_diff, boot_one, samples  # noqa: E402

ROOT = Path(__file__).resolve().parents[1]

# (token, key) pairs; key is the Saturday for weekends and the night date for weeknights.
DATA_ERROR_NIGHTS = [("AMDx", "2026-02-04")]       # stale CoinGecko price: F predates the real drop
THIN_MARKET_WEEKENDS = [("AMDx", "2026-05-09")]    # W set by a few dollars of trades in a two-day-old pool
REAL_OUTLIER_WEEKENDS = [("NVDAx", "2026-11-21")]  # real move; influence check only, not an exclusion

SCENARIOS = {
    "current": ([], []),
    "A: drop data error": ([], DATA_ERROR_NIGHTS),
    "B: A + thin-market weekend": (THIN_MARKET_WEEKENDS, DATA_ERROR_NIGHTS),
    "influence: without NVDAx 21 Nov": (REAL_OUTLIER_WEEKENDS, []),
}


def drop(df, key_col, pairs):
    if not pairs:
        return df
    keys = set(pairs)
    return df[[(t, k) not in keys for t, k in zip(df["token_symbol"], df[key_col].astype(str))]]


def figures(weekends, nights):
    """Every published figure that uses the weekend or weeknight panels (all stocks)."""
    w = weekends[weekends["asset_type"] == "stock"]
    n = nights[nights["asset_type"] == "stock"]
    t = OVERPAY_MIN["stocks"]
    fade = w[w["m"].abs() >= FADE_MIN]
    out = {
        "seller headline (undersell_down, m <= -1%)": (bootstrap(w[w["m"] <= -t], "undersell_down"), "pct"),
        "buyer figure (overpay_up, m >= 1%)": (bootstrap(w[w["m"] >= t], "overpay_up"), "pct"),
        "weekend median share kept (|m| >= 0.5%)": (bootstrap(fade, "median_g_over_m"), "num"),
        "weekend slope b (|m| >= 0.5%)": (bootstrap(fade, "slope_b"), "num"),
    }
    ns = samples(n, "stocks")
    out["weeknight median share kept"] = (boot_one(ns["median_g_over_m"], "median_g_over_m"), "num")
    out["weeknight slope b"] = (boot_one(ns["slope_b"], "slope_b"), "num")
    w2 = w.copy()
    w2["week"] = (pd.to_datetime(w2["saturday"]) - timedelta(days=5)).dt.strftime("%Y-%m-%d")
    d = boot_diff(ns["median_g_over_m"], samples(w2, "stocks")["median_g_over_m"], "median_g_over_m")
    out["night minus weekend, median share kept"] = (
        {"estimate": d["difference"], "ci_low": d["ci_low"], "ci_high": d["ci_high"],
         "n_asset_weekends": d["n_asset_weekends"], "n_weekends": d["n_weekends"]}, "num")
    out["scatter: stock-weekends shown / used for the fit"] = ({"estimate": len(w), "n": len(fade)}, "count")
    return out


def fmt(r, kind):
    if kind == "count":
        return f"{r['estimate']} dots, {r['n']} in the fit"
    f = (lambda x: f"{100 * x:.2f}%") if kind == "pct" else (lambda x: f"{x:.2f}")
    n = r.get("n_asset_weekends", r.get("n_asset_nights"))
    p = r.get("n_weekends", r.get("n_nights"))
    return f"{f(r['estimate'])} ({f(r['ci_low'])} to {f(r['ci_high'])}; {n}/{p})"


def main():
    weekends = pd.read_csv(ROOT / "results" / "weekend_panel.csv")
    nights = pd.read_csv(ROOT / "results" / "weeknights" / "night_panel.csv")
    weekends, nights = weekends[weekends["included"]], nights[nights["included"]]

    results = {}
    for name, (wk_out, nt_out) in SCENARIOS.items():
        results[name] = figures(drop(weekends, "saturday", wk_out), drop(nights, "night", nt_out))
        assert len(drop(weekends, "saturday", wk_out)) == len(weekends) - len(wk_out)
        assert len(drop(nights, "night", nt_out)) == len(nights) - len(nt_out)

    # The current scenario must reproduce the committed results exactly.
    v21 = pd.read_csv(ROOT / "results" / "v2_1" / "primary.csv").query("group == 'all stocks'").set_index("measure")
    wn = pd.read_csv(ROOT / "results" / "weeknights" / "primary.csv")
    wn = wn.query("group == 'all stocks' and set == 'all'").set_index("measure")
    cmp_ = pd.read_csv(ROOT / "results" / "weeknights" / "comparison.csv")
    cmp_ = cmp_.query("group == 'all stocks'").set_index("measure")
    cur = results["current"]
    checks = [
        (cur["seller headline (undersell_down, m <= -1%)"][0], v21.loc["undersell_down"]),
        (cur["buyer figure (overpay_up, m >= 1%)"][0], v21.loc["overpay_up"]),
        (cur["weekend median share kept (|m| >= 0.5%)"][0], v21.loc["median_g_over_m"]),
        (cur["weekend slope b (|m| >= 0.5%)"][0], v21.loc["slope_b"]),
        (cur["weeknight median share kept"][0], wn.loc["median_g_over_m"]),
        (cur["weeknight slope b"][0], wn.loc["slope_b"]),
    ]
    for got, want in checks:
        for k in ("estimate", "ci_low", "ci_high"):
            assert abs(got[k] - want[k]) < 1e-12, (k, got[k], want[k])
    d = cur["night minus weekend, median share kept"][0]
    for k, kk in (("estimate", "difference"), ("ci_low", "ci_low"), ("ci_high", "ci_high")):
        assert abs(d[k] - cmp_.loc["median_g_over_m", kk]) < 1e-12, (k, d[k])
    print("Current scenario reproduces the committed results exactly.\n")

    for fig in cur:
        print(fig)
        for name in SCENARIOS:
            r, kind = results[name][fig]
            print(f"  {name:34} {fmt(r, kind)}")
        print()


if __name__ == "__main__":
    main()
