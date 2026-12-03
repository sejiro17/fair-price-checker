import "server-only";
import { getCache } from "@vercel/functions";

// Shared plumbing for live data (CoinGecko prices and pools, Jupiter quotes).
//
// 1. Every request to a source is tried once, then retried once with a slightly longer timeout.
// 2. A successful result is kept as the "last good" snapshot in Vercel's Runtime Cache (shared by every function
//    instance in a region, kept for a day) and in this instance's memory. If the Runtime Cache is not provided
//    (getCache() then uses memory, with one console.warn) or a read fails (the package returns null), the copy in
//    memory is used, so the fallback never depends on the Runtime Cache working.
// 3. If both tries fail, the last good snapshot is served and marked delayed. Only if there is none does the
//    caller get null, and the page shows its calm "unavailable right now" state.
// Expected network trouble (timeouts, connection errors, 429 and 5xx answers) is logged with console.warn so it
// does not raise the dev overlay; anything else is a real bug and stays console.error.

const TIMEOUTS_MS = [3_000, 4_000]; // first try, then one retry: a hanging source falls back within about 7 s
const KEEP_SECONDS = 24 * 3600; // how long a last good snapshot stays available
const FAIL_MEMO_MS = 15_000; // after a failure, wait this long before asking the source again

export class HttpError extends Error {
  readonly status: number;
  constructor(status: number, message: string) {
    super(message);
    this.name = "HttpError";
    this.status = status;
  }
}

/** A failure that follows from the source being unavailable (already logged where it happened), not a bug. */
export class UpstreamError extends Error {
  name = "UpstreamError";
}

/** A call deliberately not made (the CoinGecko Demo budget): expected, and not logged. */
export class Skipped extends UpstreamError {
  name = "Skipped";
}

/** Timeouts, dropped connections, rate limits and server errors: things that happen to any live source. */
export function isExpected(err: unknown): boolean {
  if (!(err instanceof Error)) return false;
  if (err instanceof UpstreamError) return true;
  if (err.name === "TimeoutError" || err.name === "AbortError") return true;
  if (err instanceof TypeError && /fetch failed|network|socket|ECONN|ENOTFOUND|terminated/i.test(`${err.message} ${String(err.cause ?? "")}`)) return true;
  if (err instanceof HttpError) return err.status === 429 || err.status >= 500;
  return false;
}

export function report(tag: string, err: unknown) {
  if (err instanceof Skipped) return;
  const message = err instanceof Error ? err.message : String(err);
  if (isExpected(err)) console.warn(`[${tag}] ${message}`);
  else console.error(`[${tag}]`, err);
}

/**
 * GET a JSON document: one try, then one retry with a longer timeout (or the given timeouts). Throws the last error.
 * onAttempt, if given, is called once per request sent (used to count Jupiter requests for a daily cap).
 */
export async function fetchJson(
  url: string, headers: Record<string, string>, label: string, timeouts: number[] = TIMEOUTS_MS, onAttempt?: () => void,
): Promise<unknown> {
  let last: unknown;
  for (const ms of timeouts) {
    onAttempt?.();
    try {
      const res = await fetch(url, { headers, cache: "no-store", signal: AbortSignal.timeout(ms) });
      if (!res.ok) throw new HttpError(res.status, `${label} returned ${res.status}`);
      return await res.json();
    } catch (err) {
      last = err;
      if (!isExpected(err)) break; // a 404 or a bad answer will not fix itself on a retry
    }
  }
  throw last;
}

export type LiveResult<T> = { value: T; fetchedAt: number; delayed: boolean };
type Snapshot<T> = { value: T; fetchedAt: number };

/** A loaded value that was fetched earlier than now (a shared copy): `resilient` keeps its real fetch time. */
export class Stamped<T> {
  constructor(readonly value: T, readonly fetchedAt: number) {}
}

let store: ReturnType<typeof getCache> | null = null;
const runtimeCache = () => (store ??= getCache({ namespace: "lightout-live" }));
const local = new Map<string, Snapshot<unknown>>(); // this instance's own copy of every last good snapshot

/** The newer of the Runtime Cache copy and this instance's copy; either may be missing. Never throws. */
async function readSnapshot<T>(key: string): Promise<Snapshot<T> | null> {
  let remote: Snapshot<T> | null = null;
  try {
    remote = ((await runtimeCache().get(key)) as Snapshot<T> | null) ?? null;
  } catch (err) {
    console.warn(`[last good] could not read the Runtime Cache: ${(err as Error).message}`);
  }
  const mine = local.get(key) as Snapshot<T> | undefined;
  if (mine && Date.now() - mine.fetchedAt > KEEP_SECONDS * 1000) local.delete(key);
  const kept = local.get(key) as Snapshot<T> | undefined;
  if (!remote) return kept ?? null;
  return kept && kept.fetchedAt > remote.fetchedAt ? kept : remote;
}

async function writeSnapshot<T>(key: string, snap: Snapshot<T>) {
  local.set(key, snap);
  try {
    await runtimeCache().set(key, snap, { ttl: KEEP_SECONDS, name: key });
  } catch (err) {
    console.warn(`[last good] could not save to the Runtime Cache: ${(err as Error).message}`);
  }
}

/**
 * A small record shared by every instance (Runtime Cache), with this instance's memory as the fallback.
 * Used for the CoinGecko Demo call budget. Never throws: a failed read returns this instance's copy or null.
 */
const sharedLocal = new Map<string, { value: unknown; until: number }>();

export async function readShared<T>(key: string): Promise<T | null> {
  try {
    const remote = (await runtimeCache().get(key)) as T | null;
    if (remote != null) return remote;
  } catch (err) {
    console.warn(`[shared] could not read the Runtime Cache: ${(err as Error).message}`);
  }
  const mine = sharedLocal.get(key);
  return mine && mine.until > Date.now() ? (mine.value as T) : null;
}

export async function writeShared<T>(key: string, value: T, ttlSeconds: number) {
  sharedLocal.set(key, { value, until: Date.now() + ttlSeconds * 1000 });
  try {
    await runtimeCache().set(key, value, { ttl: ttlSeconds, name: key });
  } catch (err) {
    console.warn(`[shared] could not save to the Runtime Cache: ${(err as Error).message}`);
  }
}

/** "cg-prices:nvidia-xstock,tesla-xstock,..." -> "cg-prices nvidia-xs…", for readable log lines. */
const shortTag = (key: string) => {
  const [kind, rest = ""] = key.split(/:(.*)/);
  return rest ? `${kind} ${rest.length > 10 ? `${rest.slice(0, 10)}…` : rest}` : kind;
};

type Memo<T> = { at: number; result: LiveResult<T> | null; ok: boolean; pending?: Promise<LiveResult<T> | null> };
const memos = new Map<string, Memo<unknown>>();

/**
 * Live data with a fallback. `load` does the network work (using fetchJson) and throws if it fails.
 * Within one server instance, a success is reused for `freshMs` and a failure for 15 seconds, so a busy page
 * does not hammer the source. Returns null only when the source failed and no last good snapshot exists.
 */
export async function resilient<T>(
  key: string, freshMs: number, load: () => Promise<T | Stamped<T>>,
): Promise<LiveResult<T> | null> {
  const memo = memos.get(key) as Memo<T> | undefined;
  if (memo?.pending) return memo.pending;
  if (memo && Date.now() - memo.at < (memo.ok ? freshMs : FAIL_MEMO_MS)) return memo.result;

  const pending = (async (): Promise<LiveResult<T> | null> => {
    try {
      const out = await load();
      const snap = out instanceof Stamped ? { value: out.value, fetchedAt: out.fetchedAt } : { value: out, fetchedAt: Date.now() };
      await writeSnapshot(key, snap);
      memos.set(key, { at: Date.now(), result: { ...snap, delayed: false }, ok: true });
      return { ...snap, delayed: false };
    } catch (err) {
      report(shortTag(key), err);
      const snap = await readSnapshot<T>(key);
      const result = snap ? { ...snap, delayed: true } : null;
      memos.set(key, { at: Date.now(), result, ok: false });
      return result;
    }
  })();
  memos.set(key, { at: memo?.at ?? 0, result: memo?.result ?? null, ok: memo?.ok ?? false, pending });
  return pending;
}

/** The last good snapshot under `key`, read without calling any source. Null if there is none. Never throws. */
export async function peek<T>(key: string): Promise<{ value: T; fetchedAt: number } | null> {
  return readSnapshot<T>(key);
}

/** A value that never changes once known (an official close): reuse the stored copy, else fetch it once. */
export async function permanent<T>(key: string, load: () => Promise<T | null>): Promise<T | null> {
  const snap = await readSnapshot<T>(key);
  if (snap) return snap.value;
  const value = await load();
  if (value !== null) await writeSnapshot(key, { value, fetchedAt: Date.now() });
  return value;
}
