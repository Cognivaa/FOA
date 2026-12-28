const express = require('express');
const router = express.Router();
const ctrl = require('./dashboard.controller');
const { authenticate } = require('../../middleware/auth.middleware');
const { resolveTenant } = require('../../middleware/tenant.middleware');

router.use(authenticate, resolveTenant);

router.get('/overview', ctrl.getOverview);
router.get('/projects', ctrl.getProjects);
router.get('/finance', ctrl.getFinance);
router.get('/employees', ctrl.getEmployees);

module.exports = router;

