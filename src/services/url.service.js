const Url = require('../models/Url');
const Click = require('../models/Click');
const { generateRandomCode } = require('../utils/base62');
const cache = require('./cache.service');
const { parseUserAgent, parseGeo, createFingerprint } = require('./geo.service');
const fetch = require('node-fetch');
const bcrypt = require('bcryptjs');

const RESERVED_CODES = ['api', 'auth', 'admin', 'login', 'signup', 'dashboard', 'shorten', 'static', 'health'];

/**
 * Generate a unique short code (retries on collision)
 */
async function generateUniqueCode(length = 7, maxAttempts = 5) {
  for (let i = 0; i < maxAttempts; i++) {
    const code = generateRandomCode(length);
    const existing = await Url.findOne({ shortCode: code });
    if (!existing) return code;
  }
  throw new Error('Failed to generate unique short code after multiple attempts');
}

/**
 * Fetch OG metadata from a URL (best-effort, non-blocking)
 */
async function fetchOgMeta(url) {
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 3000);
    const res = await fetch(url, { signal: controller.signal, headers: { 'User-Agent': 'Mozilla/5.0' } });
    clearTimeout(timeout);
    const html = await res.text();

    const getTag = (pattern) => { const m = html.match(pattern); return m ? m[1] : ''; };

    return {
      title: getTag(/<title[^>]*>([^<]+)<\/title>/i) ||
             getTag(/property="og:title"[^>]*content="([^"]+)"/i) || '',
      description: getTag(/property="og:description"[^>]*content="([^"]+)"/i) ||
                   getTag(/name="description"[^>]*content="([^"]+)"/i) || '',
      image: getTag(/property="og:image"[^>]*content="([^"]+)"/i) || '',
      favicon: `https://www.google.com/s2/favicons?domain=${new URL(url).hostname}&sz=64`,
    };
  } catch {
    return {};
  }
}

/**
 * Create a shortened URL
 */
async function createShortUrl({ longUrl, userId = null, alias = null, expiresAt = null, password = null }) {
  // Validate URL format
  try { new URL(longUrl); } catch { throw new Error('Invalid URL format'); }

  let shortCode;
  let isCustomAlias = false;

  if (alias) {
    // Custom alias validation
    if (!/^[a-zA-Z0-9_-]{3,30}$/.test(alias)) {
      throw new Error('Alias must be 3-30 characters (letters, numbers, _ or -)');
    }
    if (RESERVED_CODES.includes(alias.toLowerCase())) {
      throw new Error(`"${alias}" is a reserved keyword`);
    }
    const existing = await Url.findOne({ shortCode: alias });
    if (existing) throw new Error(`Alias "${alias}" is already taken`);
    shortCode = alias;
    isCustomAlias = true;
  } else {
    shortCode = await generateUniqueCode();
  }

  // Hash password if provided
  let hashedPassword = null;
  if (password) {
    const salt = await bcrypt.genSalt(10);
    hashedPassword = await bcrypt.hash(password, salt);
  }

  // Fetch OG metadata asynchronously (don't await to keep response fast)
  const ogMetaPromise = fetchOgMeta(longUrl);

  const url = await Url.create({
    shortCode,
    longUrl,
    userId,
    isCustomAlias,
    expiresAt: expiresAt ? new Date(expiresAt) : null,
    password: hashedPassword,
    hasPassword: !!password,
  });

  // Update OG meta in background
  ogMetaPromise.then(async (ogMeta) => {
    if (ogMeta && Object.keys(ogMeta).length > 0) {
      await Url.findByIdAndUpdate(url._id, { ogMeta });
    }
  }).catch(() => {});

  // Cache the shortCode → longUrl mapping
  await cache.set(`url:${shortCode}`, longUrl);

  return url;
}

/**
 * Resolve a short code to a long URL (with caching)
 */
async function resolveShortCode(shortCode) {
  // 1. Check Redis cache first (fastest path)
  const cached = await cache.get(`url:${shortCode}`);
  if (cached) return { longUrl: cached, fromCache: true };

  // 2. Query database
  const url = await Url.findOne({ shortCode, isActive: true }).select('+password');
  if (!url) return null;

  // 3. Check expiry
  if (url.expiresAt && url.expiresAt < new Date()) {
    return { expired: true };
  }

  // Cache for next time
  if (!url.hasPassword) {
    await cache.set(`url:${shortCode}`, url.longUrl);
  }

  return { longUrl: url.longUrl, urlDoc: url, fromCache: false };
}

/**
 * Record a click event (fire-and-forget, non-blocking)
 */
async function recordClick(urlId, shortCode, req) {
  try {
    const ip = req.headers['x-forwarded-for']?.split(',')[0]?.trim() || req.ip;
    const ua = req.headers['user-agent'] || '';
    const referrer = req.headers['referer'] || req.headers['referrer'] || 'Direct';

    const geo = parseGeo(ip);
    const device = parseUserAgent(ua);
    const fingerprint = createFingerprint(ip, ua);

    // Check if this is a unique visitor (in last 24h)
    const since = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const existingClick = await Click.findOne({ urlId, fingerprint, createdAt: { $gte: since } });
    const isUnique = !existingClick;

    await Click.create({
      urlId, shortCode,
      ip, ...geo, ...device,
      referrer: referrer.substring(0, 500),
      fingerprint, isUnique,
    });

    // Increment counters
    const update = { $inc: { totalClicks: 1 } };
    if (isUnique) update['$inc'].uniqueClicks = 1;
    await Url.findByIdAndUpdate(urlId, update);
  } catch (err) {
    // Non-critical — don't throw
    console.error('Click recording error:', err.message);
  }
}

/**
 * Soft-delete a URL and invalidate cache
 */
async function deleteUrl(shortCode, userId) {
  const url = await Url.findOneAndUpdate(
    { shortCode, userId },
    { isActive: false },
    { new: true }
  );
  if (!url) return null;
  await cache.del(`url:${shortCode}`);
  return url;
}

module.exports = { createShortUrl, resolveShortCode, recordClick, deleteUrl, fetchOgMeta };
