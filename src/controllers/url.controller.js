const Url = require('../models/Url');
const { createShortUrl, deleteUrl, fetchOgMeta } = require('../services/url.service');
const { generateQR } = require('../services/qr.service');
const { success, error, paginated } = require('../utils/response');
const { del: cacheDelete } = require('../services/cache.service');
const csv = require('csv-parser');
const multer = require('multer');
const { Readable } = require('stream');
const bcrypt = require('bcryptjs');

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 2 * 1024 * 1024 } });

/**
 * POST /api/v1/urls — shorten a URL
 */
const shorten = async (req, res, next) => {
  try {
    const { longUrl, alias, expiresAt, password } = req.body;
    const userId = req.user?._id || null;

    const url = await createShortUrl({ longUrl, userId, alias, expiresAt, password });
    const shortUrl = `${process.env.BASE_URL}/${url.shortCode}`;

    return success(res, { ...url.toObject(), shortUrl }, 201, 'URL shortened successfully');
  } catch (err) {
    if (err.message.includes('Alias') || err.message.includes('Invalid URL') || err.message.includes('reserved')) {
      return error(res, err.message, 400);
    }
    next(err);
  }
};

/**
 * GET /api/v1/urls — list user's URLs
 */
const getMyUrls = async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(50, parseInt(req.query.limit) || 10);
    const skip = (page - 1) * limit;

    const query = { userId: req.user._id, isActive: true };
    if (req.query.search) {
      query.$or = [
        { shortCode: new RegExp(req.query.search, 'i') },
        { longUrl: new RegExp(req.query.search, 'i') },
      ];
    }

    const [urls, total] = await Promise.all([
      Url.find(query).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
      Url.countDocuments(query),
    ]);

    const enriched = urls.map(u => ({
      ...u,
      shortUrl: `${process.env.BASE_URL}/${u.shortCode}`,
      isExpired: u.expiresAt ? u.expiresAt < new Date() : false,
    }));

    return paginated(res, enriched, total, page, limit);
  } catch (err) { next(err); }
};

/**
 * DELETE /api/v1/urls/:code — soft delete a URL
 */
const deleteMyUrl = async (req, res, next) => {
  try {
    const url = await deleteUrl(req.params.code, req.user._id);
    if (!url) return error(res, 'URL not found or not owned by you', 404);
    return success(res, null, 200, 'URL deleted');
  } catch (err) { next(err); }
};

/**
 * GET /api/v1/urls/:code/qr — generate QR code
 */
const getQR = async (req, res, next) => {
  try {
    const url = await Url.findOne({ shortCode: req.params.code, isActive: true });
    if (!url) return error(res, 'URL not found', 404);

    const shortUrl = `${process.env.BASE_URL}/${url.shortCode}`;
    const qrDataUrl = await generateQR(shortUrl, {
      darkColor: req.query.color || '#1a1a2e',
      width: parseInt(req.query.size) || 300,
    });

    return success(res, { qr: qrDataUrl, shortUrl });
  } catch (err) { next(err); }
};

/**
 * POST /api/v1/urls/bulk — bulk shorten from JSON array or CSV file
 */
const bulkShorten = async (req, res, next) => {
  try {
    const userId = req.user?._id || null;
    let urls = [];

    if (req.file) {
      // CSV file
      urls = await parseCsv(req.file.buffer);
    } else if (Array.isArray(req.body.urls)) {
      urls = req.body.urls;
    } else {
      return error(res, 'Provide urls array or CSV file', 400);
    }

    if (urls.length > 100) return error(res, 'Maximum 100 URLs per bulk request', 400);

    const results = await Promise.allSettled(
      urls.map(u => createShortUrl({ longUrl: typeof u === 'string' ? u : u.url, userId }))
    );

    const data = results.map((r, i) => {
      if (r.status === 'fulfilled') {
        return { success: true, shortUrl: `${process.env.BASE_URL}/${r.value.shortCode}`, shortCode: r.value.shortCode };
      }
      return { success: false, error: r.reason.message, original: urls[i] };
    });

    return success(res, data, 200, `Processed ${urls.length} URLs`);
  } catch (err) { next(err); }
};

function parseCsv(buffer) {
  return new Promise((resolve, reject) => {
    const results = [];
    Readable.from(buffer.toString())
      .pipe(csv())
      .on('data', row => results.push(row.url || row.URL || row.longUrl || Object.values(row)[0]))
      .on('end', () => resolve(results))
      .on('error', reject);
  });
}

/**
 * POST /api/v1/urls/:code/verify-password — check password for protected links
 */
const verifyPassword = async (req, res, next) => {
  try {
    const url = await Url.findOne({ shortCode: req.params.code, isActive: true }).select('+password');
    if (!url) return error(res, 'URL not found', 404);
    if (!url.hasPassword) return error(res, 'URL is not password-protected', 400);

    const valid = await bcrypt.compare(req.body.password || '', url.password);
    if (!valid) return error(res, 'Incorrect password', 401);

    return success(res, { longUrl: url.longUrl });
  } catch (err) { next(err); }
};

/**
 * GET /api/v1/urls/:code/preview — OG metadata preview
 */
const getPreview = async (req, res, next) => {
  try {
    const url = await Url.findOne({ shortCode: req.params.code, isActive: true });
    if (!url) return error(res, 'URL not found', 404);

    let ogMeta = url.ogMeta;
    if (!ogMeta || !ogMeta.title) {
      ogMeta = await fetchOgMeta(url.longUrl);
    }
    return success(res, { shortCode: url.shortCode, longUrl: url.longUrl, ogMeta });
  } catch (err) { next(err); }
};

module.exports = { shorten, getMyUrls, deleteMyUrl, getQR, bulkShorten, upload, verifyPassword, getPreview };
