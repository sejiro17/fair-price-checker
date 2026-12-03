"""Intercept of the pre-registered v2.1 fade regression, for drawing its line on the website. Makes no API calls.

Run from the project folder:  .venv/bin/python scripts/fitted_line.py
Same model as v2.1 Primary 1 (analysis_plan.md): ordinary least squares g = a + b * m, all stocks, the included
asset-weekends in results/weekend_panel.csv (spike, burn-in and missing-point exclusions already applied), weekend
moves of 0.5% or more in size. The slope is refitted with the frozen v2.1 function and must match the stored value;
if it does not, nothing is written. No new test and no interval: the intercept is used only to draw the line.
"""

import sys
from pathlib import Path

import numpy as np
import pandas as pd

sys.path.insert(0, str(Path(__file__).resolve().parent))
from panels import load_weekend_panel  # noqa: E402
from weekend_analysis_v2_1 import FADE_MIN, slope  # noqa: E402

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "results" / "v2_1" / "fitted_line.csv"
NOTE = "computed on 2 Dec 2026 from the pre-registered v2.1 model, used only to draw the line on the website"


def main():
    panel = load_weekend_panel()
    used = panel[panel["included"] & (panel["asset_type"] == "stock")]
    sample = used[used["m"].abs() >= FADE_MIN]

    stored = pd.read_csv(ROOT / "results" / "v2_1" / "primary.csv")
    stored = stored[(stored["group"] == "all stocks") & (stored["measure"] == "slope_b")].iloc[0]

    b = slope(sample)
    a = sample["g"].mean() - b * sample["m"].mean()  # OLS intercept for the same fit
    n, weekends = len(sample), sample["saturday"].nunique()
    print(f"sample: {n} stock-weekends from {weekends} weekends (stored: {stored['n_asset_weekends']} / {stored['n_weekends']})")
    print(f"refitted slope {b:.10f} | stored {stored['estimate']:.10f} | difference {b - stored['estimate']:.2e}")

    ok = round(b, 2) == round(stored["estimate"], 2) and n == stored["n_asset_weekends"] \
        and weekends == stored["n_weekends"]
    if not ok:
        sys.exit("MISMATCH: the refit does not reproduce the stored v2.1 slope or sample. Nothing written.")
    # Cross-check with numpy's least squares (independent of the v2.1 slope function).
    b_np, a_np = np.polyfit(sample["m"], sample["g"], 1)
    assert abs(b_np - b) < 1e-9 and abs(a_np - a) < 1e-9, (b_np, a_np)

    pd.DataFrame([{"group": "all stocks", "model": "g = a + b * m (OLS), |m| >= 0.5%", "slope_b": b, "intercept_a": a,
                   "n_asset_weekends": n, "n_weekends": weekends, "note": NOTE}]).to_csv(OUT, index=False)
    print(f"MATCH to two decimals ({b:.2f}). Intercept a = {a:.6f} ({100 * a:.3f} percentage points). Wrote {OUT.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
