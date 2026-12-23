import { dehydrate, hydrate, Query, QueryClient } from '@tanstack/react-query';
import { storageService } from '@/core/lib/storage';
import { logger } from '@/core/lib/logger';

const QUERY_CACHE_STORAGE_KEY = 'bahipen:rq_cache:v1';
const CACHE_MAX_AGE_MS = 1000 * 60 * 60 * 24; // 24 hours
const PERSIST_DEBOUNCE_MS = 1500;
export const MAX_PERSISTED_CACHE_BYTES = 64 * 1024; // Hard 64KB cap to keep synchronous MMKV reads fast

// Persist only high-reuse reference/navigation queries so MMKV stays tiny (<64KB) and instant.
const PERSISTABLE_ROOT_KEYS = new Set<string>([
  'categories',
  'myGroups',
  'myFriends',
  'user_profile',
  'preferences',
  'dashboard',
]);

interface PersistedCacheEnvelope {
  timestamp: number;
  state: ReturnType<typeof dehydrate>;
}

function utf8ByteLength(value: string): number {
  let bytes = 0;
  for (let index = 0; index < value.length; index += 1) {
    const codePoint = value.codePointAt(index) ?? 0;
    if (codePoint <= 0x7f) {
      bytes += 1;
    } else if (codePoint <= 0x7ff) {
      bytes += 2;
    } else if (codePoint <= 0xffff) {
      bytes += 3;
    } else {
      bytes += 4;
      index += 1;
    }
  }
  return bytes;
}

/**
 * Serializes dehydrated query state while enforcing a hard size budget by
 * evicting the largest persisted query entries first. Returns `null` if nothing fits.
 */
export function serializeBoundedQueryCache(
  dehydrated: ReturnType<typeof dehydrate>,
  timestamp: number,
  maxBytes = MAX_PERSISTED_CACHE_BYTES
): string | null {
  if (dehydrated.queries.length === 0) return null;

  const mutations = JSON.stringify(dehydrated.mutations);
  const prefix = `{"timestamp":${JSON.stringify(timestamp)},"state":{"mutations":${mutations},"queries":[`;
  const suffix = ']}}';
  let bytes = utf8ByteLength(prefix) + suffix.length;
  const queryBudget = maxBytes - bytes;
  if (queryBudget <= 0) return null;

  const entries = dehydrated.queries.flatMap((query, index) => {
    const json = JSON.stringify(query);
    if (json.length > queryBudget) return [];
    const entryBytes = utf8ByteLength(json);
    return entryBytes <= queryBudget ? [{ index, json, bytes: entryBytes }] : [];
  });
  const smallestFirst = [...entries].sort(
    (first, second) => first.bytes - second.bytes || second.index - first.index
  );

  const retained = new Set<number>();
  for (const entry of smallestFirst) {
    const nextSize = bytes + entry.bytes + (retained.size > 0 ? 1 : 0);
    if (nextSize > maxBytes) break;
    bytes = nextSize;
    retained.add(entry.index);
  }

  if (retained.size === 0) return null;
  const queries = entries.filter((entry) => retained.has(entry.index)).map((entry) => entry.json);
  return prefix + queries.join(',') + suffix;
}

function shouldPersistQuery(query: Query): boolean {
  if (query.state.status !== 'success') return false;
  const rootKey = Array.isArray(query.queryKey) ? query.queryKey[0] : undefined;
  return typeof rootKey === 'string' && PERSISTABLE_ROOT_KEYS.has(rootKey);
}

/**
 * Hydrates safe, non-sensitive lookup queries synchronously from MMKV at app startup.
 */
export function hydratePersistedQueryCache(client: QueryClient): void {
  try {
    const raw = storageService.get(QUERY_CACHE_STORAGE_KEY);
    if (!raw) return;

    if (raw.length > MAX_PERSISTED_CACHE_BYTES || utf8ByteLength(raw) > MAX_PERSISTED_CACHE_BYTES) {
      storageService.delete(QUERY_CACHE_STORAGE_KEY);
      return;
    }

    const parsed = JSON.parse(raw) as PersistedCacheEnvelope | null;
    if (!parsed || typeof parsed.timestamp !== 'number' || !parsed.state) {
      storageService.delete(QUERY_CACHE_STORAGE_KEY);
      return;
    }

    if (Date.now() - parsed.timestamp > CACHE_MAX_AGE_MS) {
      storageService.delete(QUERY_CACHE_STORAGE_KEY);
      return;
    }

    hydrate(client, parsed.state);
  } catch (err) {
    if (__DEV__) {
      logger.warn('[QueryPersistence] Failed to hydrate persisted cache:', err);
    }
    storageService.delete(QUERY_CACHE_STORAGE_KEY);
  }
}

/**
 * Subscribes to QueryCache mutations/success events and writes dehydrated state
 * with debouncing so rapid navigations never stall the JS thread.
 */
export function subscribeQueryCachePersistence(client: QueryClient): () => void {
  let timer: ReturnType<typeof setTimeout> | null = null;

  const schedulePersist = () => {
    if (timer) {
      clearTimeout(timer);
    }
    timer = setTimeout(() => {
      try {
        const dehydrated = dehydrate(client, {
          shouldDehydrateQuery: shouldPersistQuery,
        });
        if (!dehydrated.queries.length) return;
        const serialized = serializeBoundedQueryCache(dehydrated, Date.now());
        if (!serialized) {
          storageService.delete(QUERY_CACHE_STORAGE_KEY);
          return;
        }
        storageService.set(QUERY_CACHE_STORAGE_KEY, serialized);
      } catch (err) {
        if (__DEV__) {
          logger.warn('[QueryPersistence] Failed to persist cache:', err);
        }
      }
    }, PERSIST_DEBOUNCE_MS);
  };

  const unsubscribe = client.getQueryCache().subscribe((event) => {
    if (
      event.type === 'updated' &&
      event.action?.type === 'success' &&
      shouldPersistQuery(event.query)
    ) {
      schedulePersist();
    }
  });

  return () => {
    if (timer) clearTimeout(timer);
    unsubscribe();
  };
}

/**
 * Clears persisted query cache on login/logout so multi-account data never leaks.
 */
export function clearPersistedQueryCache(): void {
  storageService.delete(QUERY_CACHE_STORAGE_KEY);
}
