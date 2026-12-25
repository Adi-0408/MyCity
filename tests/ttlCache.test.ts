import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  clearTtlCachePrefix,
  readTtlCache,
  withTtlCache,
  writeTtlCache,
} from '../src/lib/ttlCache';

describe('ttlCache', () => {
  beforeEach(() => {
    localStorage.clear();
    clearTtlCachePrefix('test_');
  });

  it('caches values and deduplicates concurrent in-flight fetches', async () => {
    const fetcher = vi.fn(async () => ({ items: [1, 2, 3] }));
    const [a, b] = await Promise.all([
      withTtlCache('test_dedup', 60_000, fetcher),
      withTtlCache('test_dedup', 60_000, fetcher),
    ]);
    expect(fetcher).toHaveBeenCalledTimes(1);
    expect(a).toEqual(b);

    const c = await withTtlCache('test_dedup', 60_000, fetcher);
    expect(fetcher).toHaveBeenCalledTimes(1);
    expect(c).toEqual({ items: [1, 2, 3] });
  });

  it('expires stale entries and bypasses when forceRefresh=true', async () => {
    writeTtlCache('test_exp', 'old', -100);
    expect(readTtlCache('test_exp')).toBeNull();

    const fetcher = vi.fn(async () => 'fresh');
    expect(await withTtlCache('test_exp', 60_000, fetcher)).toBe('fresh');
    expect(await withTtlCache('test_exp', 60_000, fetcher, { forceRefresh: true })).toBe('fresh');
    expect(fetcher).toHaveBeenCalledTimes(2);
  });
});
