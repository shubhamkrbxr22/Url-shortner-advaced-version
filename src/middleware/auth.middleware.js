const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { error } = require('../utils/response');

const protect = async (req, res, next) => {
  try {
    let token;
    const auth = req.headers.authorization;

    if (auth && auth.startsWith('Bearer ')) {
      token = auth.split(' ')[1];
    } else if (req.cookies && req.cookies.token) {
      token = req.cookies.token;
    }

    if (!token) return error(res, 'Not authenticated. Please log in.', 401);

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id);
    if (!user) return error(res, 'User no longer exists', 401);

    req.user = user;
    next();
  } catch (err) {
    if (err.name === 'JsonWebTokenError') return error(res, 'Invalid token', 401);
    if (err.name === 'TokenExpiredError') return error(res, 'Token expired. Please log in again.', 401);
    return error(res, 'Authentication failed', 401);
  }
};

/**
 * Optional auth — attaches user if token is present, but doesn't block the request
 */
const optionalAuth = async (req, res, next) => {
  try {
    const auth = req.headers.authorization;
    if (auth && auth.startsWith('Bearer ')) {
      const token = auth.split(' ')[1];
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      req.user = await User.findById(decoded.id);
    }
  } catch {
    // ignore auth errors for optional routes
  }
  next();
};

const adminOnly = (req, res, next) => {
  if (!req.user || !req.user.isAdmin) {
    return error(res, 'Admin access required', 403);
  }
  next();
};

module.exports = { protect, optionalAuth, adminOnly };
