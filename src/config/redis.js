const { createClient } = require('redis');

let redisClient = null;
let redisAvailable = false;

const connectRedis = async () => {
  if (process.env.REDIS_ENABLED !== 'true') {
    console.log('⚠️  Redis disabled via REDIS_ENABLED=false');
    return;
  }

  try {
    redisClient = createClient({ url: process.env.REDIS_URL });
    redisClient.on('error', (err) => {
      if (redisAvailable) console.error('Redis error:', err.message);
    });
    await redisClient.connect();
    await redisClient.ping();
    redisAvailable = true;
    console.log('✅ Redis connected');
  } catch (err) {
    console.warn(`⚠️  Redis not available (${err.message}) — caching disabled`);
    redisClient = null;
    redisAvailable = false;
  }
};

const getRedis = () => redisClient;
const isRedisAvailable = () => redisAvailable;

module.exports = { connectRedis, getRedis, isRedisAvailable };
