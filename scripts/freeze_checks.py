"""Final checks before freezing the findings. Makes no API calls.

Run from the project folder:  .venv/bin/python scripts/freeze_checks.py
Primary 2, drop side, all stocks (weekend falls of 1% or more; shortfall = average of g - m):
  1. discovery vs test, each with a 95% weekend-bootstrap interval, and their difference;
  2. per stock: the average seller shortfall and its sample size.
Writes results/freeze/drop_side_split.csv and results/freeze/drop_side_per_stock.csv.
"""

from datetime import date
import sys
from pathlib import Path

import numpy as np
import pandas as pd

sys.path.insert(0, str(Path(__file__).resolve().parent))
from panels import load_weekend_panel  # noqa: E402

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "results" / "freeze"
RESAMPLES = 5000
SEED = 20261201
DROP = -0.01


def shortfall(d):
    return np.mean(d["g"] - d["m"])


def weekend_groups(d):
    sats = d["saturday"].to_numpy()
    return [np.flatnonzero(sats == s) for s in pd.unique(sats)]


def draw(d, groups, rng):
    return d.iloc[np.concatenate([groups[i] for i in rng.integers(0, len(groups), len(groups))])]


def main():
    panel = load_weekend_panel()
    drops = panel[panel["included"] & (panel["asset_type"] == "stock") & (panel["m"] <= DROP)]
    disc, test = drops[drops["set"] == "discovery"], drops[drops["set"] == "test"]
    assert (drops["saturday"] >= str(date(2026, 8, 1))).equals(drops["set"] == "test")

    gd, gt, rng = weekend_groups(disc), weekend_groups(test), np.random.default_rng(SEED)
    d_draws, t_draws = [], []
    for _ in range(RESAMPLES):
        d_draws.append(shortfall(draw(disc, gd, rng)))
        t_draws.append(shortfall(draw(test, gt, rng)))
    d_draws, t_draws = np.array(d_draws), np.array(t_draws)
    diff = d_draws - t_draws
    rows = [
        {"set": "discovery", "estimate": shortfall(disc), "ci_low": np.percentile(d_draws, 2.5),
         "ci_high": np.percentile(d_draws, 97.5), "n_asset_weekends": len(disc), "n_weekends": len(gd)},
        {"set": "test", "estimate": shortfall(test), "ci_low": np.percentile(t_draws, 2.5),
         "ci_high": np.percentile(t_draws, 97.5), "n_asset_weekends": len(test), "n_weekends": len(gt)},
        {"set": "difference (discovery minus test)", "estimate": shortfall(disc) - shortfall(test),
         "ci_low": np.percentile(diff, 2.5), "ci_high": np.percentile(diff, 97.5),
         "n_asset_weekends": len(drops), "n_weekends": len(gd) + len(gt)},
    ]
    for r in rows:
        r["excludes_0"] = not r["ci_low"] <= 0 <= r["ci_high"]
    OUT.mkdir(parents=True, exist_ok=True)
    pd.DataFrame(rows).to_csv(OUT / "drop_side_split.csv", index=False)

    stocks = panel.loc[panel["included"] & (panel["asset_type"] == "stock"), "token_symbol"].unique()
    per = []
    for s in sorted(stocks):
        d = drops[drops["token_symbol"] == s]
        per.append({"token_symbol": s, "n_asset_weekends": len(d),
                    "average_shortfall": shortfall(d) if len(d) else np.nan,
                    "positive": bool(len(d) and shortfall(d) > 0)})
    per = pd.DataFrame(per)
    per.to_csv(OUT / "drop_side_per_stock.csv", index=False)

    print(pd.DataFrame(rows).round(4).to_string(index=False))
    print(per.round(4).to_string(index=False))
    print(f"Stocks with a positive average shortfall: {int(per['positive'].sum())} of {len(per)} "
          f"({int((per['n_asset_weekends'] > 0).sum())} have at least one qualifying weekend)")


if __name__ == "__main__":
    main()
