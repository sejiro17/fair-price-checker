"""Where the weekend and night panels live, and how they are written and read.

Each panel exists twice:
- the full panel, with the token prices (F, W, M and, for weekends, sat12 and sun12), in data/panels/
  (gitignored: raw prices are not published);
- a public copy in results/, with identifiers, times, flags and inclusion columns, and the weekend or night move
  (m_pct) and Monday or next-morning gap (g_pct) as percentages. No prices.

Readers get m and g as fractions, as the analysis uses them. They read the full panel when it exists, so every
number is exactly what it was; on a fresh clone without data/, they read the public copy and convert the
percentages back (differences of about 1e-16, far below anything published).
"""

from pathlib import Path

import pandas as pd

ROOT = Path(__file__).resolve().parents[1]
PRIVATE = ROOT / "data" / "panels"
WEEKEND_FULL = PRIVATE / "weekend_panel_full.csv"
NIGHT_FULL = PRIVATE / "night_panel_full.csv"
WEEKEND_PUBLIC = ROOT / "results" / "weekend_panel.csv"
NIGHT_PUBLIC = ROOT / "results" / "weeknights" / "night_panel.csv"
PRICE_COLUMNS = ["F", "W", "M", "sat12", "sun12"]


def public_copy(panel):
    """The panel without prices: m and g become m_pct and g_pct, in the place m and g had."""
    out = panel.drop(columns=[c for c in PRICE_COLUMNS if c in panel.columns])
    out.insert(out.columns.get_loc("m"), "m_pct", 100 * out["m"])
    out.insert(out.columns.get_loc("g"), "g_pct", 100 * out["g"])
    return out.drop(columns=["m", "g"])


def write_panel(panel, full_path, public_path):
    full_path.parent.mkdir(parents=True, exist_ok=True)
    public_path.parent.mkdir(parents=True, exist_ok=True)
    panel.to_csv(full_path, index=False)
    public_copy(panel).to_csv(public_path, index=False)


def _load(full_path, public_path, prices=False):
    if full_path.exists():
        panel = pd.read_csv(full_path)
        panel["m_pct"], panel["g_pct"] = 100 * panel["m"], 100 * panel["g"]
        return panel
    if prices:
        raise SystemExit(f"{full_path.relative_to(ROOT)} not found: this step needs the token prices. "
                         "Run the weekend and weeknight analyses first.")
    panel = pd.read_csv(public_path)
    panel["m"], panel["g"] = panel["m_pct"] / 100, panel["g_pct"] / 100
    return panel


def load_weekend_panel(prices=False):
    """The weekend panel with m and g as fractions (and m_pct, g_pct). prices=True requires the full panel."""
    return _load(WEEKEND_FULL, WEEKEND_PUBLIC, prices)


def load_night_panel(prices=False):
    """The night panel with m and g as fractions (and m_pct, g_pct). prices=True requires the full panel."""
    return _load(NIGHT_FULL, NIGHT_PUBLIC, prices)
