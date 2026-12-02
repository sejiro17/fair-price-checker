"""Export the frozen results as small JSON files for the Lightout website. Makes no API calls.

Run from the project folder:  .venv/bin/python scripts/export_site_data.py
Reads only committed results (results/, findings_summary.md, validation.md). Never reads data/validation/.
Writes web/data/assets.json and web/data/findings.json: summary numbers only, each with its range and sample size.
Every sentence exported is checked to appear word for word in findings_summary.md, so the site cannot drift.
"""

import json
from pathlib import Path

import pandas as pd

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "web" / "data"
SUMMARY = (ROOT / "findings_summary.md").read_text()
NAMES = {"NVDA": "NVIDIA", "TSLA": "Tesla", "COIN": "Coinbase", "AAPL": "Apple", "CRCL": "Circle",
         "AMZN": "Amazon", "MSTR": "Strategy", "GOOGL": "Alphabet", "HOOD": "Robinhood", "META": "Meta",
         "MCD": "McDonald's", "AMD": "AMD", "MSFT": "Microsoft", "GME": "GameStop", "SPY": "S&P 500 ETF",
         "QQQ": "Nasdaq-100 ETF"}

LINES = {
    "status_open": "Real market open: token tracks the share (validated against official closes, median gap 0.13%).",
    "status_weeknight": "Past weeknight moves in tokenized stocks have typically held until the next morning's open.",
    "weekend_drop": "After past weekend drops this big, Sunday sellers got on average about 1.2% less than the price "
                    "30 minutes after Monday's open.",
    "weekend_rally": "Past weekend rallies this big showed no clear pattern across stocks.",
    "weekend_small": "Small weekend move (under 1%)",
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


def main():
    for key, line in LINES.items():
        assert line in SUMMARY, f"{key} is not word for word in findings_summary.md"
    validation = (ROOT / "validation.md").read_text()
    assert "**0.126%**" in validation and "**0.543%**" in validation, "validation.md figures changed"

    panel = pd.read_csv(ROOT / "results" / "weekend_panel.csv")
    assets = (panel[panel["stock_ticker"] != "PFE"].drop_duplicates("coin_id")
              [["coin_id", "token_symbol", "stock_ticker", "asset_type"]])
    assets = [{"coinId": r.coin_id, "symbol": r.token_symbol, "ticker": r.stock_ticker, "name": NAMES[r.stock_ticker],
               "type": r.asset_type} for r in assets.itertuples()]
    assert len(assets) == 16 and sum(a["type"] == "etf" for a in assets) == 2

    findings = {
        "source": "findings_summary.md (frozen 1 Dec 2026, additions 2 Dec 2026)",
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
    }
    OUT.mkdir(parents=True, exist_ok=True)
    (OUT / "assets.json").write_text(json.dumps(assets, indent=2) + "\n")
    (OUT / "findings.json").write_text(json.dumps(findings, indent=2) + "\n")
    print(f"Wrote {len(assets)} assets and findings to {OUT.relative_to(ROOT)}")
    print(json.dumps({k: findings[k] for k in ("weekend_drop", "weekend_rally", "weeknight_fade")}, indent=1))


if __name__ == "__main__":
    main()
