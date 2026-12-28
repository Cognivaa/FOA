const express = require('express');
const router = express.Router();
const ctrl = require('./settings.controller');
const { authenticate } = require('../../middleware/auth.middleware');
const { resolveTenant } = require('../../middleware/tenant.middleware');

router.use(authenticate, resolveTenant);

router.get('/', ctrl.getSettings);
router.patch('/', ctrl.updateSettings);

module.exports = router;

