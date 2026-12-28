const express = require('express');
const router = express.Router();
const ctrl = require('./organizations.controller');
const { authenticate } = require('../../middleware/auth.middleware');
const { resolveTenant } = require('../../middleware/tenant.middleware');

router.use(authenticate, resolveTenant);

router.get('/current', ctrl.getCurrent);
router.patch('/current', ctrl.updateCurrent);

module.exports = router;

