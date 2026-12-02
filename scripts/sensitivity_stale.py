"""Stale-price sensitivity check, as written in analysis_plan.md ("Sensitivity check: stale prices", 3 Dec 2026).
Makes no API calls. Writes results/sensitivity_stale.md only.

Run from the project folder:  .venv/bin/python scripts/sensitivity_stale.py

Rule (verbatim from the plan): a stock-weekend or stock-night is flagged as possibly stale if any price point the
measure uses (F, W and M for weekends; the matching close, night and open points for nights) falls inside a run of
4 or more consecutive hourly points with exactly the same token price.

How the wording is applied:
- "consecutive hourly points": rows of data/clean/token_hourly.csv for the same token, exactly one hour apart; a
  missing hour ends a run.
- "exactly the same token price": the price as stored in the CSV, compared as text (no rounding).
- Points used: F_time, W_time and M_time of each row in the committed weekend and night panels.
The published figures are recomputed with the frozen functions (same bootstrap, seed and thresholds) through
scripts/data_check_nov2026.py, which first checks that the unflagged run reproduces the published numbers.
"""

import sys
from pathlib import Path

import pandas as pd

sys.path.insert(0, str(Path(__file__).resolve().parent))
from data_check_nov2026 import figures, fmt  # noqa: E402

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "results" / "sensitivity_stale.md"
RUN_MIN = 4


def stale_hours(tokens):
    """(token, timestamp) pairs that sit inside a run of RUN_MIN+ identical consecutive hourly prices."""
    t = tokens.sort_values(["token_symbol", "ts"]).copy()
    g = t.groupby("token_symbol")
    same = (t["price_usd"] == g["price_usd"].shift(1)) & (t["ts"] - g["ts"].shift(1) == pd.Timedelta(hours=1))
    t["run"] = (~same).groupby(t["token_symbol"]).cumsum()
    t["run_len"] = t.groupby(["token_symbol", "run"])["ts"].transform("size")
    s = t[t["run_len"] >= RUN_MIN]
    return set(zip(s["token_symbol"], s["ts"])), s


def flag(panel, stale):
    cols = ["F_time", "W_time", "M_time"]
    hit = pd.Series(False, index=panel.index)
    for c in cols:
        ts = pd.to_datetime(panel[c], utc=True)
        hit |= pd.Series([(sym, x) in stale for sym, x in zip(panel["token_symbol"], ts)], index=panel.index)
    return hit


def main():
    tokens = pd.read_csv(ROOT / "data" / "clean" / "token_hourly.csv", dtype={"price_usd": str})
    tokens["ts"] = pd.to_datetime(tokens["timestamp_utc"], utc=True)
    stale, runs = stale_hours(tokens)

    weekends = pd.read_csv(ROOT / "results" / "weekend_panel.csv")
    nights = pd.read_csv(ROOT / "results" / "weeknights" / "night_panel.csv")
    weekends, nights = weekends[weekends["included"]].copy(), nights[nights["included"]].copy()
    weekends["stale"], nights["stale"] = flag(weekends, stale), flag(nights, stale)

    current = figures(weekends, nights)
    clean = figures(weekends[~weekends["stale"]], nights[~nights["stale"]])

    # The unflagged run must reproduce the published figures (same checks as data_check_nov2026.py).
    v21 = pd.read_csv(ROOT / "results" / "v2_1" / "primary.csv").query("group == 'all stocks'").set_index("measure")
    for fig, measure in [("seller headline (undersell_down, m <= -1%)", "undersell_down"),
                         ("buyer figure (overpay_up, m >= 1%)", "overpay_up"),
                         ("weekend median share kept (|m| >= 0.5%)", "median_g_over_m"),
                         ("weekend slope b (|m| >= 0.5%)", "slope_b")]:
        assert abs(current[fig][0]["estimate"] - v21.loc[measure, "estimate"]) < 1e-12, fig

    def counts(df, unit):
        s = df[df["asset_type"] == "stock"]
        f = s[s["stale"]]
        by = f.groupby("token_symbol").size().to_dict()
        fade = f[f["m"].abs() >= 0.005]
        return (f"{len(f)} of {len(s)} included stock-{unit} flagged "
                f"({', '.join(f'{k} {v}' for k, v in sorted(by.items())) or 'none'}); "
                f"in the published samples: {len(fade)} with |m| >= 0.5%, {int((f['m'] >= 0.01).sum())} with m >= 1%, "
                f"{int((f['m'] <= -0.01).sum())} with m <= -1%")

    etf_w = weekends[(weekends["asset_type"] == "etf") & weekends["stale"]]
    etf_n = nights[(nights["asset_type"] == "etf") & nights["stale"]]
    run_tab = runs.groupby("token_symbol").agg(hours=("ts", "size"), runs=("run", "nunique"),
                                               first=("ts", "min"), last=("ts", "max"))

    head = current["seller headline (undersell_down, m <= -1%)"][0]
    alt = clean["seller headline (undersell_down, m <= -1%)"][0]
    shift_pts = 100 * (alt["estimate"] - head["estimate"])
    gate = alt["ci_low"] <= 0 <= alt["ci_high"] or abs(shift_pts) > 0.3

    lines = [
        "# Sensitivity check: stale prices",
        "",
        "Run 3 Dec 2026 with `scripts/sensitivity_stale.py`, applying the rule added to `analysis_plan.md` on the same day,",
        "before computing (\"Sensitivity check: stale prices\"). The published results stay the primary results; this",
        "re-runs the primary measures without flagged cases. Frozen functions, same bootstrap (5,000 resamples of whole",
        "weekends or weeks, seed 20261201) and thresholds. All stocks. Percentages and ratios only.",
        "",
        "Rule: a stock-weekend or stock-night is flagged if F, W or M falls inside a run of 4 or more consecutive hourly",
        "points with exactly the same token price (consecutive = one hour apart, a missing hour ends a run; price compared",
        "exactly as stored).",
        "",
        "## Runs of 4 or more identical hourly prices in the cleaned data",
        "",
        "| Token | Hours in runs | Runs | First | Last |",
        "|---|---:|---:|---|---|",
        *[f"| {k} | {r.hours} | {r.runs} | {r['first']:%d %b %Y %H:00} | {r['last']:%d %b %Y %H:00} |"
          for k, r in run_tab.iterrows()],
        "",
        "## Flagged cases",
        "",
        f"- Weekends: {counts(weekends, 'weekends')}.",
        f"- Nights: {counts(nights, 'nights')}.",
        f"- ETFs (not part of the published stock figures): {len(etf_w)} weekends, {len(etf_n)} nights flagged.",
        "",
        "## Published figures, current vs without flagged cases",
        "",
        "Each cell: estimate (95% range; rows/weekends or nights).",
        "",
        "| Published figure | Current (published) | Without flagged cases |",
        "|---|---|---|",
    ]
    names = {
        "seller headline (undersell_down, m <= -1%)": "Seller headline: Sunday sellers after drops of 1% or more",
        "buyer figure (overpay_up, m >= 1%)": "Buyer figure: rallies of 1% or more",
        "weekend median share kept (|m| >= 0.5%)": "v2.1 median share of the weekend move kept",
        "weekend slope b (|m| >= 0.5%)": "v2.1 slope b",
        "weeknight median share kept": "Weeknight median share kept",
        "weeknight slope b": "Weeknight slope b",
        "night minus weekend, median share kept": "Night minus weekend, median share kept",
        "scatter: stock-weekends shown / used for the fit": "Scatter",
    }
    for fig, label in names.items():
        (a, kind), (b, _) = current[fig], clean[fig]
        lines.append(f"| {label} | {fmt(a, kind)} | {fmt(b, kind)} |")
    lines += [
        "",
        "## Reading",
        "",
        f"- Seller headline shift: {shift_pts:+.2f} percentage points; range without flagged cases "
        f"{100 * alt['ci_low']:.2f}% to {100 * alt['ci_high']:.2f}%. "
        + ("**Stop rule met** (range includes zero or shift above 0.3 points)." if gate else
           "Stop rule not met: the range does not include zero and the shift is under 0.3 points."),
        "- Limit of the rule: it catches prices that repeat exactly. It does not catch a feed that creeps by tiny amounts",
        "  each hour, as AMDx's did in early 2026 (see `data_check_nov2026.md`, section 6), so AMDx's stale stretch is",
        "  not flagged here.",
        "",
    ]
    OUT.write_text("\n".join(lines))
    print("\n".join(lines))
    print("STOP RULE MET" if gate else "stop rule not met")


if __name__ == "__main__":
    main()
