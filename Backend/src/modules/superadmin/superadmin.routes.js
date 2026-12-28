const express = require('express');
const router = express.Router();
const ctrl = require('./superadmin.controller');
const { authenticate, requirePlatformAdmin } = require('../../middleware/auth.middleware');

// All SuperAdmin endpoints require valid auth and platform admin role
router.use(authenticate, requirePlatformAdmin);

router.get('/dashboard', ctrl.getDashboard);
router.get('/organizations', ctrl.getOrganizations);
router.get('/organizations/:id', ctrl.getOrganization);
router.patch('/organizations/:id/status', ctrl.updateOrganizationStatus);
router.post('/organizations/:id/subscription', ctrl.assignSubscription);

router.get('/plans', ctrl.getPlans);
router.post('/plans', ctrl.createPlan);
router.patch('/plans/:id', ctrl.updatePlan);

router.get('/audit-logs', ctrl.getAuditLogs);

module.exports = router;

