const { resolveShortCode, recordClick } = require('../services/url.service');
const { error } = require('../utils/response');
const Url = require('../models/Url');

/**
 * GET /:code — main redirect handler
 * This is the hot path — must be as fast as possible
 */
const redirect = async (req, res, next) => {
  try {
    const { code } = req.params;
    const result = await resolveShortCode(code);

    if (!result) return error(res, 'Short URL not found', 404);
    if (result.expired) return error(res, 'This link has expired', 410);

    // Password-protected link — send them to frontend unlock page
    if (result.urlDoc?.hasPassword) {
      const frontendUrl = `${process.env.BASE_URL}/unlock.html?code=${code}`;
      return res.redirect(302, frontendUrl);
    }

    // Record click asynchronously (don't block the redirect)
    const urlId = result.urlDoc?._id || (await Url.findOne({ shortCode: code })?._id);
    if (urlId) {
      setImmediate(() => recordClick(urlId, code, req));
    } else {
      // Get id from DB if we came from cache
      Url.findOne({ shortCode: code }).then(url => {
        if (url) setImmediate(() => recordClick(url._id, code, req));
      }).catch(() => {});
    }

    return res.redirect(302, result.longUrl);
  } catch (err) { next(err); }
};

module.exports = { redirect };
