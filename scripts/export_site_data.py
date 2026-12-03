"""Export the frozen results as small JSON files for the Lightout website. Makes no API calls.

Run from the project folder:  .venv/bin/python scripts/export_site_data.py
Reads committed results (results/, findings_summary.md, validation.md, liquidity_check.md) and the Solana mint
addresses from data/raw/history/selection.json (public addresses saved by scripts/select_stocks.py).
Never reads data/validation/.
Writes web/data/assets.json and web/data/findings.json (summary numbers, each with its range and sample size), and
web/data/weekends.json and web/data/nights.json (per asset-weekend and asset-night: the move m and next-open gap g, in %
only, never prices). Rerun after any change to the results.
Every sentence exported is checked to appear word for word in findings_summary.md, so the site cannot drift.
"""

import json
import re
import sys
from pathlib import Path

import pandas as pd

sys.path.insert(0, str(Path(__file__).resolve().parent))
from panels import load_night_panel, load_weekend_panel  # noqa: E402

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "web" / "data"
SUMMARY = (ROOT / "findings_summary.md").read_text()
NAMES = {"NVDA": "NVIDIA", "TSLA": "Tesla", "COIN": "Coinbase", "AAPL": "Apple", "CRCL": "Circle",
         "AMZN": "Amazon", "MSTR": "Strategy", "GOOGL": "Alphabet", "HOOD": "Robinhood", "META": "Meta",
         "MCD": "McDonald's", "AMD": "AMD", "MSFT": "Microsoft", "GME": "GameStop", "SPY": "S&P 500 ETF",
         "QQQ": "Nasdaq-100 ETF"}

LINES = {
    "status_open": "Tokens track the real shares (validated against official closes, median gap 0.13%).",
    "status_weeknight": "Past weeknight moves in tokenized stocks have typically held until the next morning's open.",
    "weekend_drop": "After past weekend drops this big, Sunday sellers got on average about 1.2% less than the price "
                    "30 minutes after Monday's open.",
    "weekend_rally": "Past weekend rallies this big showed no clear pattern across stocks.",
    "weekend_small": "Small weekend move (under 1%)",
    "finding_rally": "Weekend rallies pointed the same way, with buyers paying more, but the evidence was not clear "
                     "enough to claim.",
    # Share cards: the headline's own clause (the card capitalises the first letter).
    "card_drop": "after a weekend drop of 1% or more, Sunday sellers got on average about 1.2% less than the price "
                 "30 minutes after Monday's open.",
}


def result(path, **match):
    df = pd.read_csv(ROOT / path)
    for k, v in match.items():
        df = df[df[k] == v]
    assert len(df) == 1, (path, match, len(df))
    r = df.iloc[0]
    nights = "n_nights" in r
    return {"estimate": float(r["estimate"]), "ci_low": float(r["ci_low"]), "ci_high": float(r["ci_high"]),
            "n": int(r["n_asset_nights"] if nights else r["n_asset_weekends"]),
            "periods": int(r["n_nights"] if nights else r["n_weekends"]), "unit": "nights" if nights else "weekends"}


def moves(panel, date_col):
    """Included rows only, PFEx excluded: {symbol: [[date, m %, g %], ...]} oldest first. Percentages, never prices."""
    used = panel[panel["included"] & (panel["stock_ticker"] != "PFE")].sort_values(date_col)
    rows = {}
    for r in used.itertuples():
        rows.setdefault(r.token_symbol, []).append([getattr(r, date_col), round(r.m_pct, 3), round(r.g_pct, 3)])
    return json.dumps({"period": "Jul 2025 to Nov 2026", "unit": "%", "rows": rows}, separators=(",", ":"))


def comparison(measure):
    df = pd.read_csv(ROOT / "results" / "weeknights" / "comparison.csv")
    r = df[(df["group"] == "all stocks") & (df["measure"] == measure)].iloc[0]
    return {"night": float(r["night"]), "weekend": float(r["weekend"]), "difference": float(r["difference"]),
            "ci_low": float(r["ci_low"]), "ci_high": float(r["ci_high"]), "n_weeks": int(r["n_weeks"])}


def drop_split():
    df = pd.read_csv(ROOT / "results" / "freeze" / "drop_side_split.csv").set_index("set")
    return {s: {"estimate": float(df.loc[s, "estimate"]), "ci_low": float(df.loc[s, "ci_low"]),
                "ci_high": float(df.loc[s, "ci_high"]), "n": int(df.loc[s, "n_asset_weekends"]),
                "periods": int(df.loc[s, "n_weekends"])} for s in ("discovery", "test")}


def fit_line():
    """Slope and intercept of the pre-registered v2.1 fit (results/v2_1/fitted_line.csv, from scripts/fitted_line.py)."""
    r = pd.read_csv(ROOT / "results" / "v2_1" / "fitted_line.csv").iloc[0]
    stored = result("results/v2_1/primary.csv", group="all stocks", measure="slope_b")["estimate"]
    assert abs(r["slope_b"] - stored) < 1e-12, "fitted_line.csv does not match the stored v2.1 slope"
    return {"slope": float(r["slope_b"]), "intercept": float(r["intercept_a"]), "min_move": 0.005}


def official_check():
    """Headline re-run with official close/open on the 4 stocks checked (findings_summary.md, Validation)."""
    for text in ("the drop-side shortfall was 1.20% using token prices and 1.13% using the official close and open",
                 "These 4 stocks make up 22 of the headline's 92 stock-weekends"):
        assert text in SUMMARY, text
    return {"token": 0.0120, "official": 0.0113, "stocks": ["TSLA", "NVDA", "AAPL", "MSTR"], "n": 22, "of": 92}


def weekend_volume():
    """Weekend vs weekday pool volume (liquidity_check.md, section 1), parsed from its results table."""
    text = (ROOT / "liquidity_check.md").read_text()
    assert "### Result: PASS (5 of 5 clearly lower" in text, "liquidity_check.md result changed"
    rows = re.findall(r"^\| (\w+x) \| ([^|]+) \|[^|]+\|[^|]+\|[^|]+\| \*\*([0-9.]+)\*\* \|", text, re.M)
    ratios = {sym: float(r) for sym, _, r in rows}
    assert sorted(ratios) == ["AAPLx", "MSTRx", "NVDAx", "SPYx", "TSLAx"], ratios
    return {"ratios": ratios, "low": min(ratios.values()), "high": max(ratios.values()),
            "measure": "median weekend hourly volume / median weekday hourly volume, biggest Solana pool per token",
            "window_end": "1 Dec 2026", "source": "liquidity_check.md"}


def main():
    words = SUMMARY.replace("**", "")  # bold markers are formatting, not words
    for key, line in LINES.items():
        assert line in words, f"{key} is not word for word in findings_summary.md"
    validation = (ROOT / "validation.md").read_text()
    assert "**0.126%**" in validation and "**0.543%**" in validation, "validation.md figures changed"

    panel = load_weekend_panel()
    assets = (panel[panel["stock_ticker"] != "PFE"].drop_duplicates("coin_id")
              [["coin_id", "token_symbol", "stock_ticker", "asset_type"]])
    mints = {c["coin_id"]: c["solana_address"]
             for c in json.loads((ROOT / "data" / "raw" / "history" / "selection.json").read_text())["chosen"]}
    assets = [{"coinId": r.coin_id, "symbol": r.token_symbol, "ticker": r.stock_ticker, "name": NAMES[r.stock_ticker],
               "type": r.asset_type, "mint": mints[r.coin_id]} for r in assets.itertuples()]
    assert len(assets) == 16 and sum(a["type"] == "etf" for a in assets) == 2

    findings = {
        "source": "findings_summary.md (frozen 1 Dec 2026, additions 2 and 3 Dec 2026)",
        "period": "Jul 2025 to Nov 2026",
        "lines": LINES,
        "weekend_drop": result("results/v2_1/primary.csv", group="all stocks", measure="undersell_down"),
        "weekend_rally": result("results/v2_1/primary.csv", group="all stocks", measure="overpay_up"),
        "weekend_fade": result("results/v2_1/primary.csv", group="all stocks", measure="median_g_over_m"),
        "weeknight_fade": result("results/weeknights/primary.csv", group="all stocks", set="all",
                                 measure="median_g_over_m"),
        "validation": {"median_abs_close_gap": 0.00126, "p95_abs_close_gap": 0.00543, "assets_checked": 5,
                       "asset_days": 1746, "source": "validation.md"},
        "threshold": 0.01,
        "weekend_volume": weekend_volume(),
        "weekend_slope": result("results/v2_1/primary.csv", group="all stocks", measure="slope_b"),
        "weeknight_slope": result("results/weeknights/primary.csv", group="all stocks", set="all", measure="slope_b"),
        "night_vs_weekend_fade": comparison("median_g_over_m"),
        "drop_split": drop_split(),
        "official_check": official_check(),
        "weekend_fit_line": fit_line(),  # for drawing the chart line only; never shown as text
    }
    OUT.mkdir(parents=True, exist_ok=True)
    (OUT / "weekends.json").write_text(moves(panel, "saturday") + "\n")
    nights = load_night_panel()
    (OUT / "nights.json").write_text(moves(nights, "night") + "\n")
    (OUT / "assets.json").write_text(json.dumps(assets, indent=2) + "\n")
    (OUT / "findings.json").write_text(json.dumps(findings, indent=2) + "\n")
    print(f"Wrote {len(assets)} assets and findings to {OUT.relative_to(ROOT)}")
    print(json.dumps({k: findings[k] for k in ("weekend_drop", "weekend_rally", "weeknight_fade")}, indent=1))


if __name__ == "__main__":
    main()
