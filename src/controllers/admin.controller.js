const { getGlobalStats } = require('../services/analytics.service');
const User = require('../models/User');
const Url = require('../models/Url');
const { success, error } = require('../utils/response');

/**
 * GET /api/v1/admin/stats — global stats (admin only)
 */
const globalStats = async (req, res, next) => {
  try {
    const stats = await getGlobalStats();
    return success(res, stats);
  } catch (err) { next(err); }
};

/**
 * GET /api/v1/admin/users — list all users (admin only)
 */
const listUsers = async (req, res, next) => {
  try {
    const users = await User.find().sort({ createdAt: -1 }).limit(100);
    return success(res, { users });
  } catch (err) { next(err); }
};

/**
 * DELETE /api/v1/admin/urls/:code — force-delete any URL
 */
const forceDeleteUrl = async (req, res, next) => {
  try {
    const url = await Url.findOneAndUpdate(
      { shortCode: req.params.code },
      { isActive: false }
    );
    if (!url) return error(res, 'URL not found', 404);
    return success(res, null, 200, 'URL force-deleted by admin');
  } catch (err) { next(err); }
};

module.exports = { globalStats, listUsers, forceDeleteUrl };
