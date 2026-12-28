const express = require('express');
const router = express.Router();
const ctrl = require('./audit-logs.controller');
const { authenticate } = require('../../middleware/auth.middleware');
const { resolveTenant } = require('../../middleware/tenant.middleware');

router.use(authenticate, resolveTenant);

router.get('/', ctrl.listAuditLogs);

module.exports = router;

