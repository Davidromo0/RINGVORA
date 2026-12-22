/**
 * Runtime LRU + stale-while-revalidate asset cache for renders and audio.
 * Budget (Rule 7): max 900 entries / 400 MB total.
 */
export const CACHE_NAME = 'ringside-runtime-assets-v1';
export const MAX_CACHE_ENTRIES = 900;
export const MAX_CACHE_BYTES = 400 * 1024 * 1024;

export interface CacheEntryMeta {
  url: string;
  bytes: number;
  lastAccess: number;
}

export class LruCacheIndex {
  private entries = new Map<string, CacheEntryMeta>();
  private totalBytes = 0;

  constructor(
    private readonly maxEntries = MAX_CACHE_ENTRIES,
    private readonly maxBytes = MAX_CACHE_BYTES
  ) {}

  get size(): number {
    return this.entries.size;
  }

  get bytes(): number {
    return this.totalBytes;
  }

  touch(url: string, bytes: number, now = Date.now()): string[] {
    const existing = this.entries.get(url);
    if (existing) {
      this.totalBytes -= existing.bytes;
      this.entries.delete(url);
    }
    this.entries.set(url, { url, bytes: Math.max(0, bytes), lastAccess: now });
    this.totalBytes += Math.max(0, bytes);
    return this.evictIfNeeded();
  }

  remove(url: string): void {
    const existing = this.entries.get(url);
    if (!existing) return;
    this.totalBytes -= existing.bytes;
    this.entries.delete(url);
  }

  has(url: string): boolean {
    return this.entries.has(url);
  }

  private evictIfNeeded(): string[] {
    const evicted: string[] = [];
    while (
      this.entries.size > this.maxEntries ||
      (this.totalBytes > this.maxBytes && this.entries.size > 1)
    ) {
      const oldestKey = this.entries.keys().next().value;
      if (!oldestKey) break;
      const entry = this.entries.get(oldestKey)!;
      this.entries.delete(oldestKey);
      this.totalBytes -= entry.bytes;
      evicted.push(oldestKey);
    }
    return evicted;
  }
}

const runtimeIndex = new LruCacheIndex();

async function getCache(): Promise<Cache | null> {
  if (typeof window === 'undefined' || !('caches' in window)) return null;
  try {
    return await window.caches.open(CACHE_NAME);
  } catch {
    return null;
  }
}

/**
 * Stale-while-revalidate fetch helper with LRU eviction.
 * Serves cached response immediately when present and refreshes in the background.
 */
export async function fetchAssetCached(url: string): Promise<Response> {
  const cache = await getCache();
  if (!cache) return fetch(url);

  const cached = await cache.match(url);
  const revalidate = async () => {
    try {
      const fresh = await fetch(url);
      if (fresh.ok) {
        const clone = fresh.clone();
        const blob = await clone.blob();
        await cache.put(url, fresh.clone());
        const evicted = runtimeIndex.touch(url, blob.size);
        for (const oldUrl of evicted) {
          await cache.delete(oldUrl);
        }
      }
      return fresh;
    } catch {
      return cached ?? new Response(null, { status: 504 });
    }
  };

  if (cached) {
    // Background refresh
    void revalidate();
    return cached;
  }
  return revalidate();
}

export function getRuntimeCacheStats(): { entries: number; bytes: number } {
  return { entries: runtimeIndex.size, bytes: runtimeIndex.bytes };
}
