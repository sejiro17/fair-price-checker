"""Weekend analysis v2. Changes decided after seeing v1 (see results_v2.md). Makes no API calls.

Run from the project folder:  .venv/bin/python scripts/weekend_analysis_v2.py
Uses the same asset-weekends as v1 (results/weekend_panel.csv) and writes results/v2/.
Adds: discovery-vs-test differences with intervals, an "always guess up" baseline,
a split by weekend direction, and a full table per move-size bucket.
"""

import sys
from pathlib import Path

import numpy as np
import pandas as pd

sys.path.insert(0, str(Path(__file__).resolve().parent))
from panels import load_weekend_panel  # noqa: E402

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "results" / "v2"
BUCKETS = [(0, 0.005, "under 0.5%"), (0.005, 0.01, "0.5% to 1%"), (0.01, 0.02, "1% to 2%"),
           (0.02, np.inf, "2% or more")]
RESAMPLES = 5000
SEED = 20261201
MIN_ROWS, MIN_WEEKENDS = 30, 8


def stats(m, g):
    if len(m) == 0:
        return {}
    up = g > 0
    out = {"hit_rate": np.mean(m * g > 0), "always_up_rate": np.mean(up)}
    out["hit_minus_always_up"] = out["hit_rate"] - out["always_up_rate"]
    out["chance_hit_rate"] = np.mean(m > 0) * np.mean(up) + np.mean(m < 0) * np.mean(g < 0)
    out["hit_minus_chance"] = out["hit_rate"] - out["chance_hit_rate"]
    var = np.var(m)
    out["slope_b"] = np.cov(m, g, bias=True)[0, 1] / var if len(m) > 1 and var > 0 else np.nan
    big = np.abs(m) >= 0.005
    out["median_g_over_m"] = np.median(g[big] / m[big]) if big.any() else np.nan
    return out


def weekend_groups(df):
    sats = df["saturday"].to_numpy()
    return [np.flatnonzero(sats == s) for s in pd.unique(sats)]


def resample(groups, rng):
    return np.concatenate([groups[i] for i in rng.integers(0, len(groups), len(groups))])


def bootstrap(df, labels):
    """Estimates and 95% intervals for one subset, resampling whole weekends."""
    m, g = df["m"].to_numpy(), df["g"].to_numpy()
    estimate = stats(m, g)
    if not estimate:
        return [{**labels, "n_asset_weekends": 0, "n_weekends": 0, "too_small": True}]
    groups, rng = weekend_groups(df), np.random.default_rng(SEED)
    draws = {k: [] for k in estimate}
    for _ in range(RESAMPLES):
        idx = resample(groups, rng)
        for k, v in stats(m[idx], g[idx]).items():
            draws[k].append(v)
    n, w = len(df), len(groups)
    with np.errstate(all="ignore"):
        return [{**labels, "metric": k, "estimate": v,
                 "ci_low": np.nan if np.isnan(v) else np.nanpercentile(draws[k], 2.5),
                 "ci_high": np.nan if np.isnan(v) else np.nanpercentile(draws[k], 97.5),
                 "n_asset_weekends": n, "n_weekends": w, "too_small": n < MIN_ROWS or w < MIN_WEEKENDS}
                for k, v in estimate.items()]


def difference(disc, test, labels):
    """Discovery minus test, resampling weekends within each set separately (they share no weekends)."""
    md, gd, mt, gt = disc["m"].to_numpy(), disc["g"].to_numpy(), test["m"].to_numpy(), test["g"].to_numpy()
    est_d, est_t = stats(md, gd), stats(mt, gt)
    keys = ["hit_rate", "slope_b", "hit_minus_always_up"]
    gd_, gt_, rng = weekend_groups(disc), weekend_groups(test), np.random.default_rng(SEED)
    draws = {k: [] for k in keys}
    for _ in range(RESAMPLES):
        a, b = resample(gd_, rng), resample(gt_, rng)
        sa, sb = stats(md[a], gd[a]), stats(mt[b], gt[b])
        for k in keys:
            draws[k].append(sa[k] - sb[k])
    rows = []
    for k in keys:
        lo, hi = np.nanpercentile(draws[k], 2.5), np.nanpercentile(draws[k], 97.5)
        rows.append({**labels, "metric": k, "discovery": est_d[k], "test": est_t[k],
                     "difference": est_d[k] - est_t[k], "ci_low": lo, "ci_high": hi,
                     "includes_0": lo <= 0 <= hi, "n_discovery": len(disc), "n_test": len(test),
                     "weekends_discovery": len(gd_), "weekends_test": len(gt_)})
    return rows


def main():
    panel = load_weekend_panel()
    used = panel[panel["included"]]
    directions = {"all": used, "up weekends": used[used["m"] > 0], "down weekends": used[used["m"] < 0]}
    OUT.mkdir(parents=True, exist_ok=True)

    rows, diffs = [], []
    for direction, d in directions.items():
        for group, sub in (("all assets", d), ("stocks", d[d["asset_type"] == "stock"]),
                           ("etfs", d[d["asset_type"] == "etf"])):
            for lo, hi, bucket in [(0, np.inf, "all sizes")] + BUCKETS:
                part = sub[(sub["m"].abs() >= lo) & (sub["m"].abs() < hi)]
                rows += bootstrap(part, {"direction": direction, "group": group, "move_size": bucket})
        for lo, hi, bucket in [(0, np.inf, "all sizes")] + BUCKETS:
            part = d[(d["m"].abs() >= lo) & (d["m"].abs() < hi)]
            diffs += difference(part[part["set"] == "discovery"], part[part["set"] == "test"],
                                {"direction": direction, "move_size": bucket})
    pd.DataFrame(rows).to_csv(OUT / "metrics_v2.csv", index=False)
    pd.DataFrame(diffs).to_csv(OUT / "discovery_vs_test_v2.csv", index=False)
    print(f"Asset-weekends used: {len(used)} (up {len(directions['up weekends'])}, "
          f"down {len(directions['down weekends'])}, zero {int((used['m'] == 0).sum())})")


if __name__ == "__main__":
    main()
