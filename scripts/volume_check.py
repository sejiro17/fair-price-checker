"""Weekend vs weekday hourly pool volume, as written in liquidity_check.md (section 1). Makes no API calls.

Run from the project folder:  .venv/bin/python scripts/volume_check.py
Reads data/clean/pool_hourly.csv and prints the table and the verdict. Writes no files.
"""

import sys
from pathlib import Path

import pandas as pd

sys.path.insert(0, str(Path(__file__).resolve().parent))
from weekend_analysis import HOLIDAYS, NEW_YORK  # noqa: E402

ROOT = Path(__file__).resolve().parents[1]
TOKENS = {"tesla-xstock": "TSLAx", "nvidia-xstock": "NVDAx", "apple-xstock": "AAPLx",
          "microstrategy-xstock": "MSTRx", "sp500-xstock": "SPYx"}
LAST_HOUR = pd.Timestamp("2026-12-01 18:00", tz="UTC")
BURN_IN = pd.Timedelta(days=14)
THRESHOLD, MOST = 0.60, 3


def main():
    pools = pd.read_csv(ROOT / "data" / "clean" / "pool_hourly.csv", parse_dates=["timestamp_utc"])
    rows = []
    for coin_id, symbol in TOKENS.items():
        p = pools[pools["coin_id"] == coin_id].set_index("timestamp_utc")["volume_usd"]
        hours = pd.date_range(p.index.min() + BURN_IN, LAST_HOUR, freq="h")
        vol = p.reindex(hours, fill_value=0.0)  # no candle = no trades
        ny_date = hours.tz_convert(NEW_YORK).date
        weekday = pd.Series([d.weekday() for d in ny_date], index=hours)
        holiday = pd.Series([d in HOLIDAYS for d in ny_date], index=hours)
        wkend, wkday = vol[weekday >= 5], vol[(weekday < 5) & ~holiday]
        med_e, med_d = wkend.median(), wkday.median()
        ratio = med_e / med_d if med_d > 0 else float("nan")
        rows.append({"token": symbol, "window_start": hours[0].date(), "weekend_hours": len(wkend),
                     "weekday_hours": len(wkday), "median_weekend_$": med_e, "median_weekday_$": med_d,
                     "ratio": ratio, "clearly_lower": bool(ratio < THRESHOLD),
                     "zero_hours_weekend_%": 100 * (wkend == 0).mean(), "zero_hours_weekday_%": 100 * (wkday == 0).mean(),
                     "mean_weekend_$": wkend.mean(), "mean_weekday_$": wkday.mean(),
                     "flag": "weekday median is 0" if med_d == 0 else ""})
    out = pd.DataFrame(rows)
    print(out.round(3).to_string(index=False))
    n = int(out["clearly_lower"].sum())
    print(f"\nClearly lower (ratio < {THRESHOLD}): {n} of {len(out)} -> "
          f"{'PASS' if n >= MOST else 'FAIL'} (needs at least {MOST})")


if __name__ == "__main__":
    main()
