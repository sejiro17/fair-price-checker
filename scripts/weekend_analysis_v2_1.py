"""Weekend analysis v2.1: the primary measures in analysis_plan.md ("v2.1 primary measures").
Makes no API calls.

Run from the project folder:  .venv/bin/python scripts/weekend_analysis_v2_1.py
Uses the same asset-weekends as v1 and v2 (results/weekend_panel.csv) and writes
results/v2_1/primary.csv and results/v2_1/secondary_buckets.csv (v2 bucket results without slope b).
"""

import sys
from pathlib import Path

import numpy as np
import pandas as pd

sys.path.insert(0, str(Path(__file__).resolve().parent))
from panels import load_weekend_panel  # noqa: E402

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "results" / "v2_1"
RESAMPLES = 5000
SEED = 20261201
MIN_ROWS, MIN_WEEKENDS = 30, 8
VOLATILE = {"MSTRx", "CRCLx", "MSFTx", "AMDx", "GMEx"}
FADE_MIN = 0.005
OVERPAY_MIN = {"stocks": 0.01, "etfs": 0.005}


def slope(d):
    m, g = d["m"].to_numpy(), d["g"].to_numpy()
    return np.cov(m, g, bias=True)[0, 1] / np.var(m) if len(m) > 1 and np.var(m) > 0 else np.nan


MEASURES = {
    "median_g_over_m": lambda d: np.median(d["g"] / d["m"]),
    "slope_b": slope,
    "overpay_up": lambda d: np.mean(d["m"] - d["g"]),
    "undersell_down": lambda d: np.mean(d["g"] - d["m"]),
}


def bootstrap(df, measure):
    """Estimate and 95% interval, resampling whole weekends."""
    f = MEASURES[measure]
    sats = df["saturday"].to_numpy()
    groups = [np.flatnonzero(sats == s) for s in pd.unique(sats)]
    rng = np.random.default_rng(SEED)
    draws = [f(df.iloc[np.concatenate([groups[i] for i in rng.integers(0, len(groups), len(groups))])])
             for _ in range(RESAMPLES)]
    lo, hi = np.nanpercentile(draws, 2.5), np.nanpercentile(draws, 97.5)
    n, w = len(df), len(groups)
    return {"estimate": f(df), "ci_low": lo, "ci_high": hi, "excludes_0": not lo <= 0 <= hi,
            "excludes_1": not lo <= 1 <= hi, "n_asset_weekends": n, "n_weekends": w,
            "too_small": n < MIN_ROWS or w < MIN_WEEKENDS}


def main():
    panel = load_weekend_panel()
    used = panel[panel["included"]]
    stocks = used[used["asset_type"] == "stock"]
    groups = {
        "all stocks": (stocks, "stocks"),
        "five volatile stocks": (stocks[stocks["token_symbol"].isin(VOLATILE)], "stocks"),
        "other stocks": (stocks[~stocks["token_symbol"].isin(VOLATILE)], "stocks"),
        "etfs": (used[used["asset_type"] == "etf"], "etfs"),
    }
    assert set(VOLATILE) <= set(stocks["token_symbol"]), "a volatile stock is missing from the data"

    rows = []
    for name, (df, kind) in groups.items():
        fade = df[df["m"].abs() >= FADE_MIN]
        for measure in ("median_g_over_m", "slope_b"):
            rows.append({"primary": "1 fade", "group": name, "measure": measure,
                         "sample": f"|m| >= {FADE_MIN:.1%}", **bootstrap(fade, measure)})
        t = OVERPAY_MIN[kind]
        rows.append({"primary": "2 overpay", "group": name, "measure": "overpay_up", "sample": f"m >= {t:.1%}",
                     **bootstrap(df[df["m"] >= t], "overpay_up")})
        rows.append({"primary": "2 overpay", "group": name, "measure": "undersell_down",
                     "sample": f"m <= -{t:.1%}", **bootstrap(df[df["m"] <= -t], "undersell_down")})
    OUT.mkdir(parents=True, exist_ok=True)
    pd.DataFrame(rows).to_csv(OUT / "primary.csv", index=False)

    v2 = pd.read_csv(ROOT / "results" / "v2" / "metrics_v2.csv")
    within_bucket_slope = (v2["metric"] == "slope_b") & (v2["move_size"] != "all sizes")
    v2[~within_bucket_slope].to_csv(OUT / "secondary_buckets.csv", index=False)
    print(pd.DataFrame(rows).round(4).to_string(index=False))


if __name__ == "__main__":
    main()
