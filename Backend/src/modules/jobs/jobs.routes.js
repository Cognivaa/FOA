const express = require('express');
const router = express.Router();
const ctrl = require('./jobs.controller');
const { authenticate } = require('../../middleware/auth.middleware');
const { resolveTenant } = require('../../middleware/tenant.middleware');

router.use(authenticate, resolveTenant);

router.post('/', ctrl.createJob);
router.get('/', ctrl.listJobs);
router.get('/:id', ctrl.getJob);
router.patch('/:id', ctrl.updateJob);
router.patch('/:id/status', ctrl.updateStatus);
router.post('/:id/assign', ctrl.assignEmployees);
router.get('/:id/billing-summary', ctrl.getBillingSummary);

module.exports = router;

