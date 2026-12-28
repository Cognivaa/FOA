const express = require('express');
const router = express.Router();
const ctrl = require('./reports.controller');
const { authenticate } = require('../../middleware/auth.middleware');
const { resolveTenant } = require('../../middleware/tenant.middleware');

router.use(authenticate, resolveTenant);

router.get('/billing', ctrl.getBilling);
router.get('/payments', ctrl.getPayments);
router.get('/tax', ctrl.getTax);
router.get('/project-progress', ctrl.getProjectProgress);

module.exports = router;

