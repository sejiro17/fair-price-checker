import "server-only";
import { getCache } from "@vercel/functions";

// Shared plumbing for live data (CoinGecko prices and pools, Jupiter quotes).
//
// 1. Every request to a source is tried once, then retried once with a slightly longer timeout.
// 2. A successful result is kept as the "last good" snapshot in Vercel's Runtime Cache (shared by every function
//    instance in a region, kept for a day). Outside Vercel, getCache() falls back to an in-memory cache.
// 3. If both tries fail, the last good snapshot is served and marked delayed. Only if there is none does the
//    caller get null, and the page shows its calm "unavailable right now" state.
// Expected network trouble (timeouts, connection errors, 429 and 5xx answers) is logged with console.warn so it
// does not raise the dev overlay; anything else is a real bug and stays console.error.

const TIMEOUTS_MS = [4_000, 6_000]; // first try, then one retry with a slightly longer timeout
const KEEP_SECONDS = 24 * 3600; // how long a last good snapshot stays available
const FAIL_MEMO_MS = 15_000; // after a failure, wait this long before asking the source again

export class HttpError extends Error {
  constructor(readonly status: number, message: string) {
    super(message);
    this.name = "HttpError";
  }
}

/** A failure that follows from the source being unavailable (already logged where it happened), not a bug. */
export class UpstreamError extends Error {
  name = "UpstreamError";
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
  const message = err instanceof Error ? err.message : String(err);
  if (isExpected(err)) console.warn(`[${tag}] ${message}`);
  else console.error(`[${tag}]`, err);
}

/** GET a JSON document: one try, then one retry with a longer timeout. Throws the last error. */
export async function fetchJson(url: string, headers: Record<string, string>, label: string): Promise<unknown> {
  let last: unknown;
  for (const ms of TIMEOUTS_MS) {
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

let store: ReturnType<typeof getCache> | null = null;
const runtimeCache = () => (store ??= getCache({ namespace: "lightout-live" }));

async function readSnapshot<T>(key: string): Promise<Snapshot<T> | null> {
  try {
    return ((await runtimeCache().get(key)) as Snapshot<T> | null) ?? null;
  } catch (err) {
    console.warn(`[last good ${key}] could not read: ${(err as Error).message}`);
    return null;
  }
}

async function writeSnapshot<T>(key: string, snap: Snapshot<T>) {
  try {
    await runtimeCache().set(key, snap, { ttl: KEEP_SECONDS, name: key });
  } catch (err) {
    console.warn(`[last good ${key}] could not save: ${(err as Error).message}`);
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
export async function resilient<T>(key: string, freshMs: number, load: () => Promise<T>): Promise<LiveResult<T> | null> {
  const memo = memos.get(key) as Memo<T> | undefined;
  if (memo?.pending) return memo.pending;
  if (memo && Date.now() - memo.at < (memo.ok ? freshMs : FAIL_MEMO_MS)) return memo.result;

  const pending = (async (): Promise<LiveResult<T> | null> => {
    try {
      const value = await load();
      const snap = { value, fetchedAt: Date.now() };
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

/** A value that never changes once known (an official close): reuse the stored copy, else fetch it once. */
export async function permanent<T>(key: string, load: () => Promise<T | null>): Promise<T | null> {
  const snap = await readSnapshot<T>(key);
  if (snap) return snap.value;
  const value = await load();
  if (value !== null) await writeSnapshot(key, { value, fetchedAt: Date.now() });
  return value;
}
