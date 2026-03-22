const express = require('express');
const router = express.Router();
const { globalStats, listUsers, forceDeleteUrl } = require('../controllers/admin.controller');
const { protect } = require('../middleware/auth.middleware');
const { adminOnly } = require('../middleware/auth.middleware');

router.use(protect, adminOnly);

router.get('/stats', globalStats);
router.get('/users', listUsers);
router.delete('/urls/:code', forceDeleteUrl);

module.exports = router;
