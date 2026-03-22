const rateLimit = require('express-rate-limit');

const createLimiter = (windowMs, max, message) =>
  rateLimit({
    windowMs,
    max,
    standardHeaders: true,
    legacyHeaders: false,
    message: { status: 'error', message },
    skip: (req) => req.user?.plan === 'enterprise', // Enterprise users bypass limits
  });

// General API limiter
const apiLimiter = createLimiter(
  parseInt(process.env.RATE_LIMIT_WINDOW_MS) || 60000,
  parseInt(process.env.RATE_LIMIT_MAX_REQUESTS) || 60,
  'Too many requests. Please wait a moment.'
);

// Strict limiter for auth routes (prevent brute force)
const authLimiter = createLimiter(
  15 * 60 * 1000, // 15 minutes
  10,
  'Too many authentication attempts. Please try again in 15 minutes.'
);

// Redirect limiter (generous — real users click links fast)
const redirectLimiter = createLimiter(
  60 * 1000,
  300,
  'Redirect rate limit exceeded.'
);

// Shorten limiter for unauthenticated users
const shortenLimiter = createLimiter(
  60 * 1000,
  10,
  'Too many URLs shortened. Please sign in for higher limits.'
);

module.exports = { apiLimiter, authLimiter, redirectLimiter, shortenLimiter };
