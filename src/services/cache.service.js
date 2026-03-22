const { getRedis, isRedisAvailable } = require('../config/redis');

const CACHE_TTL = 3600; // 1 hour in seconds

const get = async (key) => {
  if (!isRedisAvailable()) return null;
  try {
    return await getRedis().get(key);
  } catch {
    return null;
  }
};

const set = async (key, value, ttl = CACHE_TTL) => {
  if (!isRedisAvailable()) return false;
  try {
    await getRedis().set(key, value, { EX: ttl });
    return true;
  } catch {
    return false;
  }
};

const del = async (key) => {
  if (!isRedisAvailable()) return false;
  try {
    await getRedis().del(key);
    return true;
  } catch {
    return false;
  }
};

const setJSON = async (key, obj, ttl = CACHE_TTL) => set(key, JSON.stringify(obj), ttl);

const getJSON = async (key) => {
  const val = await get(key);
  if (!val) return null;
  try { return JSON.parse(val); } catch { return null; }
};

module.exports = { get, set, del, setJSON, getJSON };
