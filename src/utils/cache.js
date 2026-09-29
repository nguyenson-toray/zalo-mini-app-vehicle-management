import { nativeStorage } from 'zmp-sdk/apis';

const getCache = async (key) => {
  try {
    const raw = await nativeStorage.getItem(key);
    if (!raw || !raw.expiry) return null;
    if (Date.now() > raw.expiry) {
      nativeStorage.removeItem(key).catch(() => {});
      return null;
    }
    return raw.data;
  } catch {
    return null;
  }
};

const setCache = async (key, data, ttlMs) => {
  try {
    await nativeStorage.setItem(key, { data, expiry: Date.now() + ttlMs });
  } catch {
    // ignore storage errors
  }
};

const removeCache = async (key) => {
  try {
    await nativeStorage.removeItem(key);
  } catch {
    // ignore
  }
};

/**
 * withCache — check cache trước, miss thì gọi fetchFn() rồi lưu cache.
 * @param {string} key
 * @param {number} ttlMs - thời gian cache (ms)
 * @param {Function} fetchFn - async function trả về data
 */
const withCache = async (key, ttlMs, fetchFn) => {
  const cached = await getCache(key);
  if (cached !== null) return cached;
  const data = await fetchFn();
  if (data !== null && data !== undefined) {
    await setCache(key, data, ttlMs);
  }
  return data;
};

export { getCache, setCache, removeCache, withCache };
