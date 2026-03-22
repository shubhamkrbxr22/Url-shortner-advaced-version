const timestamp = () => new Date().toISOString();

const logger = {
  info: (...args) => console.log(`[${timestamp()}] ℹ️ `, ...args),
  success: (...args) => console.log(`[${timestamp()}] ✅`, ...args),
  warn: (...args) => console.warn(`[${timestamp()}] ⚠️ `, ...args),
  error: (...args) => console.error(`[${timestamp()}] ❌`, ...args),
  request: (req) => {
    console.log(`[${timestamp()}] 🌐 ${req.method} ${req.originalUrl} — IP: ${req.ip}`);
  },
};

module.exports = logger;
