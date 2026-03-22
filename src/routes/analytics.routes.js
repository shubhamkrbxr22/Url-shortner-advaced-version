const express = require('express');
const router = express.Router();
const { getUrlAnalytics } = require('../controllers/analytics.controller');
const { protect } = require('../middleware/auth.middleware');

router.get('/:code', protect, getUrlAnalytics);

module.exports = router;
