const express = require('express');
const router = express.Router();
const { shorten, getMyUrls, deleteMyUrl, getQR, bulkShorten, upload, verifyPassword, getPreview } = require('../controllers/url.controller');
const { protect, optionalAuth } = require('../middleware/auth.middleware');
const { shortenLimiter } = require('../middleware/rateLimiter');
const validate = require('../middleware/validate.middleware');
const { body } = require('express-validator');

// Shorten URL
router.post(
  '/',
  optionalAuth,
  shortenLimiter,
  [
    body('longUrl').isURL({ require_protocol: true }).withMessage('Valid URL with http/https required'),
    body('alias').optional().trim().isLength({ min: 3, max: 30 }).matches(/^[a-zA-Z0-9_-]+$/),
    body('expiresAt').optional().isISO8601().withMessage('expiresAt must be a valid date'),
    body('password').optional().isLength({ min: 4 }).withMessage('Password must be at least 4 characters'),
  ],
  validate,
  shorten
);

// User's links (requires auth)
router.get('/', protect, getMyUrls);

// Bulk shorten
router.post('/bulk', optionalAuth, upload.single('file'), bulkShorten);

// QR code for a short URL
router.get('/:code/qr', getQR);

// OG metadata preview
router.get('/:code/preview', getPreview);

// Verify password for protected links
router.post('/:code/verify-password', [
  body('password').notEmpty().withMessage('Password required'),
], validate, verifyPassword);

// Delete a URL
router.delete('/:code', protect, deleteMyUrl);

module.exports = router;
