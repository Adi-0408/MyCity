/**
 * localStorage TTL cache + in-flight promise deduplication to minimize Firestore reads.
 */
interface CacheEnvelope<T> {
  v: 1;
  savedAt: number;
  expiresAt: number;
  data: T;
}

const memoryCache = new Map<string, CacheEnvelope<unknown>>();
const inFlightRequests = new Map<string, Promise<unknown>>();

function canUseStorage(): boolean {
  return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
}

export function readTtlCache<T>(key: string): T | null {
  const now = Date.now();
  const mem = memoryCache.get(key);
  if (mem) {
    if (mem.expiresAt > now) {
      return mem.data as T;
    }
    memoryCache.delete(key);
  }

  if (!canUseStorage()) return null;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CacheEnvelope<T>;
    if (!parsed || typeof parsed.expiresAt !== 'number' || parsed.expiresAt <= now) {
      window.localStorage.removeItem(key);
      return null;
    }
    memoryCache.set(key, parsed as CacheEnvelope<unknown>);
    return parsed.data;
  } catch {
    return null;
  }
}

export function writeTtlCache<T>(key: string, data: T, ttlMs: number): void {
  const now = Date.now();
  const envelope: CacheEnvelope<T> = {
    v: 1,
    savedAt: now,
    expiresAt: now + ttlMs,
    data,
  };
  memoryCache.set(key, envelope as CacheEnvelope<unknown>);
  if (!canUseStorage()) return;
  try {
    window.localStorage.setItem(key, JSON.stringify(envelope));
  } catch {
    // Ignore quota errors (e.g. large base64 images inside catalog entries)
  }
}

export function removeTtlCache(key: string): void {
  memoryCache.delete(key);
  if (!canUseStorage()) return;
  try {
    window.localStorage.removeItem(key);
  } catch {
    // no-op
  }
}

export function clearTtlCachePrefix(prefix: string): void {
  for (const k of Array.from(memoryCache.keys())) {
    if (k.startsWith(prefix)) memoryCache.delete(k);
  }
  if (!canUseStorage()) return;
  try {
    for (let i = window.localStorage.length - 1; i >= 0; i--) {
      const key = window.localStorage.key(i);
      if (key && key.startsWith(prefix)) {
        window.localStorage.removeItem(key);
      }
    }
  } catch {
    // no-op
  }
}

export async function withTtlCache<T>(
  key: string,
  ttlMs: number,
  fetcher: () => Promise<T>,
  options: { forceRefresh?: boolean } = {}
): Promise<T> {
  if (!options.forceRefresh) {
    const cached = readTtlCache<T>(key);
    if (cached !== null) return cached;
  }

  const active = inFlightRequests.get(key);
  if (active) return active as Promise<T>;

  const promise = (async () => {
    try {
      const data = await fetcher();
      writeTtlCache(key, data, ttlMs);
      return data;
    } finally {
      inFlightRequests.delete(key);
    }
  })();

  inFlightRequests.set(key, promise);
  return promise;
}
