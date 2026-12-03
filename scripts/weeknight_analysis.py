"""Weeknight extension, as written in analysis_plan.md ("Weeknight extension"). Makes no API calls.

Run from the project folder:  .venv/bin/python scripts/weeknight_analysis.py
Reads data/clean/token_hourly.csv. Writes the night panel (full, with prices, to data/panels/; a public copy with
percentages only to results/weeknights/night_panel.csv), primary.csv and comparison.csv.
Reuses the frozen calendar, panel code and measures, so the rules are the same code as v1 and v2.1.
"""

import sys
from datetime import timedelta
from pathlib import Path

import numpy as np
import pandas as pd

sys.path.insert(0, str(Path(__file__).resolve().parent))
from panels import NIGHT_FULL, NIGHT_PUBLIC, load_weekend_panel, write_panel  # noqa: E402
from weekend_analysis import (EARLY_CLOSES, EXCLUDED_TICKERS, MIN_ROWS, MIN_WEEKENDS, RESAMPLES,  # noqa: E402
                              SEED, TEST_FROM, build_panel, trading, utc)
from weekend_analysis_v2_1 import FADE_MIN, MEASURES, OVERPAY_MIN, VOLATILE  # noqa: E402

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "results" / "weeknights"
MIN_NIGHTS = MIN_WEEKENDS  # "fewer than 8 distinct nights"


def build_nights(tokens):
    lookup = {(r.coin_id, r.timestamp_utc): (r.price_usd, r.is_spike, r.in_burn_in)
              for r in tokens.itertuples(index=False)}
    end = tokens["timestamp_utc"].max()
    assets = tokens.drop_duplicates("coin_id")[["coin_id", "token_symbol", "stock_ticker", "asset_type"]]
    rows, day = [], tokens["timestamp_utc"].min().date()
    while True:
        nxt = day + timedelta(days=1)
        times = {"F_time": utc(day, 13 if day in EARLY_CLOSES else 16), "W_time": utc(nxt, 0), "M_time": utc(nxt, 10)}
        if times["M_time"] > end:
            break
        if day.weekday() <= 3 and trading(day) and trading(nxt):
            for a in assets.itertuples(index=False):
                row = {"night": day, "week": day - timedelta(days=day.weekday()), **a._asdict(), **times,
                       "weekday": day.strftime("%a"), "set": "test" if day >= TEST_FROM else "discovery"}
                reasons = []
                for key in ("F", "W", "M"):
                    price, spike, burn = lookup.get((a.coin_id, times[f"{key}_time"]), (np.nan, False, False))
                    row[key] = price
                    if np.isnan(price):
                        reasons.append(f"{key} missing")
                    elif spike:
                        reasons.append(f"{key} spike")
                    elif burn:
                        reasons.append(f"{key} in burn-in")
                if a.stock_ticker in EXCLUDED_TICKERS:
                    reasons = ["asset excluded"]
                row["m"], row["g"] = row["W"] / row["F"] - 1, row["M"] / row["F"] - 1
                row["included"], row["exclude_reason"] = not reasons, "; ".join(reasons)
                rows.append(row)
        day = nxt
    return pd.DataFrame(rows)


def samples(df, kind):
    """The four primary samples (v2.1 thresholds) for one group of rows."""
    t = OVERPAY_MIN[kind]
    return {"median_g_over_m": df[df["m"].abs() >= FADE_MIN], "slope_b": df[df["m"].abs() >= FADE_MIN],
            "overpay_up": df[df["m"] >= t], "undersell_down": df[df["m"] <= -t]}


def clusters(df):
    return {w: np.flatnonzero(df["week"].to_numpy() == w) for w in pd.unique(df["week"])}


def draw_rows(df, idx_by_week, weeks):
    parts = [idx_by_week[w] for w in weeks if w in idx_by_week]
    return df.iloc[np.concatenate(parts)] if parts else df.iloc[:0]


def interval(draws):
    return np.nanpercentile(draws, 2.5), np.nanpercentile(draws, 97.5)


def boot_one(df, measure):
    f, cl = MEASURES[measure], clusters(df)
    weeks = list(cl)
    rng = np.random.default_rng(SEED)
    draws = [f(draw_rows(df, cl, [weeks[i] for i in rng.integers(0, len(weeks), len(weeks))]))
             for _ in range(RESAMPLES)]
    lo, hi = interval(draws)
    n, nights = len(df), df["night"].nunique()
    return {"estimate": f(df), "ci_low": lo, "ci_high": hi, "excludes_0": not lo <= 0 <= hi,
            "excludes_1": not lo <= 1 <= hi, "n_asset_nights": n, "n_nights": nights, "n_weeks": len(weeks),
            "too_small": n < MIN_ROWS or nights < MIN_NIGHTS}


def boot_diff(nights, weekends, measure):
    """Weeknight minus weekend, both computed on the same draw of calendar weeks."""
    f = MEASURES[measure]
    cn, cw = clusters(nights), clusters(weekends)
    weeks = sorted(set(cn) | set(cw))
    rng = np.random.default_rng(SEED)
    draws, empty = [], 0
    with np.errstate(all="ignore"):
        for _ in range(RESAMPLES):
            pick = [weeks[i] for i in rng.integers(0, len(weeks), len(weeks))]
            a, b = draw_rows(nights, cn, pick), draw_rows(weekends, cw, pick)
            if len(a) < 2 or len(b) < 2:
                empty += 1
                draws.append(np.nan)
                continue
            draws.append(f(a) - f(b))
    lo, hi = interval(draws)
    small_w = len(weekends) < MIN_ROWS or weekends["saturday"].nunique() < MIN_WEEKENDS
    small_n = len(nights) < MIN_ROWS or nights["night"].nunique() < MIN_NIGHTS
    return {"night": f(nights), "weekend": f(weekends), "difference": f(nights) - f(weekends), "ci_low": lo,
            "ci_high": hi, "excludes_0": not lo <= 0 <= hi, "n_asset_nights": len(nights),
            "n_nights": nights["night"].nunique(), "n_asset_weekends": len(weekends),
            "n_weekends": weekends["saturday"].nunique(), "n_weeks": len(weeks), "draws_skipped": empty,
            "too_small": small_n or small_w}


def groups(used):
    stocks = used[used["asset_type"] == "stock"]
    return {"all stocks": (stocks, "stocks"), "etfs": (used[used["asset_type"] == "etf"], "etfs"),
            "five volatile stocks (exploratory)": (stocks[stocks["token_symbol"].isin(VOLATILE)], "stocks")}


def main():
    tokens = pd.read_csv(ROOT / "data" / "clean" / "token_hourly.csv", parse_dates=["timestamp_utc"])

    # Weekend side: rebuild with the frozen v1 code and check it against the committed panel.
    weekend = build_panel(tokens)
    committed = load_weekend_panel()
    a, b = weekend[weekend["included"]], committed[committed["included"]]
    assert len(a) == len(b) == 1081, (len(a), len(b))
    assert np.allclose(a[["m", "g"]].to_numpy(), b[["m", "g"]].to_numpy(), rtol=0, atol=1e-12)
    weekend = a.copy()
    weekend["week"] = weekend["saturday"] - timedelta(days=5)  # the Monday of the same calendar week

    panel = build_nights(tokens)
    OUT.mkdir(parents=True, exist_ok=True)
    write_panel(panel, NIGHT_FULL, NIGHT_PUBLIC)
    nights = panel[panel["included"]]
    print(f"Asset-nights: {len(panel)} | included: {len(nights)} | distinct nights: {nights['night'].nunique()} "
          f"| weeks: {nights['week'].nunique()}")
    print(panel.loc[~panel["included"], "exclude_reason"].value_counts().to_string())
    print(nights.groupby("weekday").size().to_string())

    primary, comparison = [], []
    wk_groups = groups(weekend)
    for name, (df, kind) in groups(nights).items():
        night_s, wk_s = samples(df, kind), samples(wk_groups[name][0], kind)
        for measure in MEASURES:
            primary.append({"group": name, "set": "all", "measure": measure, **boot_one(night_s[measure], measure)})
            comparison.append({"group": name, "measure": measure,
                               **boot_diff(night_s[measure], wk_s[measure], measure)})
    stocks = groups(nights)["all stocks"][0]
    for s in ("discovery", "test"):
        for measure, d in samples(stocks[stocks["set"] == s], "stocks").items():
            primary.append({"group": "all stocks", "set": s, "measure": measure, **boot_one(d, measure)})

    pd.DataFrame(primary).to_csv(OUT / "primary.csv", index=False)
    pd.DataFrame(comparison).to_csv(OUT / "comparison.csv", index=False)
    pd.set_option("display.width", 250)
    print(pd.DataFrame(primary).round(4).to_string(index=False))
    print(pd.DataFrame(comparison).round(4).to_string(index=False))


if __name__ == "__main__":
    main()
