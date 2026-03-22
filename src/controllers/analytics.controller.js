const { getAnalytics } = require('../services/analytics.service');
const { success, error } = require('../utils/response');

/**
 * GET /api/v1/analytics/:code — get analytics for a short URL
 * Protected: user must own the URL (or be admin)
 */
const getUrlAnalytics = async (req, res, next) => {
  try {
    const userId = req.user.isAdmin ? null : req.user._id;
    const data = await getAnalytics(req.params.code, userId);
    if (!data) return error(res, 'URL not found or access denied', 404);
    return success(res, data);
  } catch (err) { next(err); }
};

module.exports = { getUrlAnalytics };
