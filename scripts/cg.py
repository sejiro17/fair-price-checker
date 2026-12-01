"""Shared CoinGecko client: one place for the API key, the pause between calls,
the single retry, the error log and a call budget that survives reruns."""

import json
import os
import sys
import time
from datetime import datetime, timezone
from pathlib import Path

import requests
from dotenv import load_dotenv

ROOT = Path(__file__).resolve().parents[1]
HISTORY = ROOT / "data" / "raw" / "history"
BUDGET_FILE = HISTORY / "_api_calls.json"
ERROR_LOG = HISTORY / "_errors.log"
BASE_URL = "https://pro-api.coingecko.com/api/v3"
MAX_TOTAL_CALLS = 400  # the running total never reaches this
PAUSE_SECONDS = 1.5


class BudgetExhausted(Exception):
    pass


def log_error(message):
    HISTORY.mkdir(parents=True, exist_ok=True)
    stamp = datetime.now(timezone.utc).isoformat(timespec="seconds")
    with ERROR_LOG.open("a") as f:
        f.write(f"{stamp} {message}\n")
    print(f"  ERROR logged: {message}")


class Client:
    def __init__(self):
        load_dotenv(ROOT / ".env")
        self.key = os.getenv("COINGECKO_API_KEY", "").strip()
        if not self.key:
            sys.exit("COINGECKO_API_KEY is empty. Add it to the .env file.")
        self.session = requests.Session()
        self.session.headers.update({"x-cg-pro-api-key": self.key, "accept": "application/json"})
        self.calls_this_run = 0
        self._last_call = 0.0

    @staticmethod
    def calls_used():
        return json.loads(BUDGET_FILE.read_text())["calls"] if BUDGET_FILE.exists() else 0

    def _count_one(self):
        used = self.calls_used()
        if used + 1 >= MAX_TOTAL_CALLS:
            raise BudgetExhausted(f"{used} calls used; the next would reach the cap of {MAX_TOTAL_CALLS}.")
        HISTORY.mkdir(parents=True, exist_ok=True)
        BUDGET_FILE.write_text(json.dumps({"calls": used + 1}))  # saved before the call, so a crash cannot undercount

    def _fetch(self, path, params):
        self._count_one()
        wait = PAUSE_SECONDS - (time.monotonic() - self._last_call)
        if wait > 0:
            time.sleep(wait)
        try:
            response = self.session.get(BASE_URL + path, params=params, timeout=60)
            status, text = response.status_code, response.text.replace(self.key, "[hidden]")
        except requests.RequestException as exc:
            status, text = None, type(exc).__name__
        self._last_call = time.monotonic()
        self.calls_this_run += 1
        return status, text

    def get_json(self, path, params, label):
        """Call once, retry once on failure, then log and return None."""
        for attempt in (1, 2):
            status, text = self._fetch(path, params)
            if status == 200:
                try:
                    return json.loads(text)
                except ValueError:
                    status = "not JSON"
            if attempt == 1:
                time.sleep(30 if status == 429 else 5)
        log_error(f"{label}: failed twice, last status {status}: {text[:200]}")
        return None


def cached_json(client, path, params, save_to, label):
    """Reuse a saved response if present; otherwise call and save it. Returns None on failure."""
    if save_to.exists():
        return json.loads(save_to.read_text())
    data = client.get_json(path, params, label)
    if data is not None:
        save_to.parent.mkdir(parents=True, exist_ok=True)
        tmp = save_to.with_suffix(".part")
        tmp.write_text(json.dumps(data))
        tmp.replace(save_to)  # write then rename, so a power cut cannot leave a half-written file
    return data
