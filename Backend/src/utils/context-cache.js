/**
 * Lightweight bounded TTL cache for hot auth/tenant/company middleware lookups.
 * Disabled in `test` environment so integration tests always observe immediate DB mutations.
 */
const DEFAULT_TTL_MS = 20 * 1000;
const MAX_ENTRIES = 500;
const store = new Map();

const isCacheEnabled = () => process.env.NODE_ENV !== 'test';

const getCachedContext = async (key, fetcher, ttlMs = DEFAULT_TTL_MS) => {
  if (!isCacheEnabled()) {
    return fetcher();
  }

  const now = Date.now();
  const hit = store.get(key);
  if (hit && hit.expiresAt > now) {
    return hit.value;
  }

  const value = await fetcher();
  if (value !== null && value !== undefined) {
    if (store.size >= MAX_ENTRIES) {
      const oldestKey = store.keys().next().value;
      store.delete(oldestKey);
    }
    store.set(key, { value, expiresAt: now + ttlMs });
  }
  return value;
};

const invalidateContextKey = (key) => {
  store.delete(key);
};

const invalidateContextPrefix = (prefix) => {
  for (const key of store.keys()) {
    if (key.startsWith(prefix)) {
      store.delete(key);
    }
  }
};

module.exports = {
  getCachedContext,
  invalidateContextKey,
  invalidateContextPrefix,
};
