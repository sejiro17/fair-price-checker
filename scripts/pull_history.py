"""Step 2: download hourly history for every token in data/raw/history/selection.json.

Run from the project folder:  .venv/bin/python scripts/pull_history.py
For each token:
  a) token price, hourly, in windows of 99 days, from START_DATE to the cutoff hour;
  b) biggest Solana pool, hourly OHLCV candles, paging back from the cutoff to the pool's creation.
Resumable: every response is saved under data/raw/history/<coin_id>/ and skipped on a rerun.
The cutoff hour is fixed on the first run (data/raw/history/_cutoff.json) so reruns
ask for exactly the same windows. Failed calls are retried once, then logged and skipped.
"""

import json
from datetime import datetime, timedelta, timezone

from cg import ERROR_LOG, HISTORY, BudgetExhausted, Client, cached_json

START_DATE = datetime(2025, 6, 20, tzinfo=timezone.utc)  # just before xStocks launched; earlier windows are empty
WINDOW = timedelta(days=99)  # the docs allow up to 100 days of hourly data per call
CANDLES_PER_PAGE = 1000  # the documented maximum
CUTOFF_FILE = HISTORY / "_cutoff.json"


def get_cutoff():
    if CUTOFF_FILE.exists():
        return datetime.fromisoformat(json.loads(CUTOFF_FILE.read_text())["cutoff_utc"])
    cutoff = datetime.now(timezone.utc).replace(minute=0, second=0, microsecond=0)
    CUTOFF_FILE.write_text(json.dumps({"cutoff_utc": cutoff.isoformat()}))
    return cutoff


def pull_token(client, coin, cutoff):
    start, saved = START_DATE, 0
    while start < cutoff:
        end = min(start + WINDOW, cutoff)
        name = f"token_{start:%Y%m%dT%H}_{end:%Y%m%dT%H}.json"
        data = cached_json(client, f"/coins/{coin['coin_id']}/market_chart/range",
                           {"vs_currency": "usd", "from": int(start.timestamp()), "to": int(end.timestamp()),
                            "interval": "hourly"},
                           HISTORY / coin["coin_id"] / name, f"{coin['coin_id']} {name}")
        saved += data is not None
        start = end
    return saved


def pull_pool(client, coin, cutoff):
    created = int(datetime.fromisoformat(coin["pool_created_at"].replace("Z", "+00:00")).timestamp())
    before, pages, candles_total = int(cutoff.timestamp()), 0, 0
    while True:
        name = f"pool_{coin['pool_address']}_before_{before}.json"
        data = cached_json(client, f"/onchain/networks/solana/pools/{coin['pool_address']}/ohlcv/hour",
                           {"aggregate": 1, "limit": CANDLES_PER_PAGE, "before_timestamp": before,
                            "token": coin["solana_address"]},
                           HISTORY / coin["coin_id"] / name, f"{coin['coin_id']} {name}")
        if data is None:
            break  # logged; a rerun will try this page again
        pages += 1
        candles = data["data"]["attributes"]["ohlcv_list"]
        if not candles:
            break
        candles_total += len(candles)
        oldest = min(c[0] for c in candles)
        if oldest <= created - created % 3600 or oldest >= before:
            break
        before = oldest - 1  # the docs' way to page back without repeating a candle
    return pages, candles_total


def main():
    client = Client()
    selection = json.loads((HISTORY / "selection.json").read_text())
    cutoff = get_cutoff()
    errors_before = ERROR_LOG.read_text().count("\n") if ERROR_LOG.exists() else 0
    print(f"Cutoff {cutoff:%Y-%m-%d %H:%M} UTC. Running total before this run: {client.calls_used()} calls.")
    try:
        for coin in selection["chosen"]:
            token_files = pull_token(client, coin, cutoff)
            pages, candles = pull_pool(client, coin, cutoff)
            print(f"  {coin['token_symbol']:7} token windows saved: {token_files} | pool pages: {pages}, "
                  f"candles: {candles} | running total: {client.calls_used()}")
    except BudgetExhausted as exc:
        print(f"Stopped: {exc} Rerun to continue after the cap is raised.")
    errors_now = ERROR_LOG.read_text().count("\n") if ERROR_LOG.exists() else 0
    print(f"Done. Calls this run: {client.calls_this_run}. Running total: {client.calls_used()}. "
          f"New errors logged: {errors_now - errors_before}.")


if __name__ == "__main__":
    main()
