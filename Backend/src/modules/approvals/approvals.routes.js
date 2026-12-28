const express = require('express');
const router = express.Router();
const ctrl = require('./approvals.controller');
const { authenticate } = require('../../middleware/auth.middleware');
const { resolveTenant } = require('../../middleware/tenant.middleware');

router.use(authenticate, resolveTenant);

router.get('/pending', ctrl.listPending);
router.get('/history', ctrl.listHistory);
router.get('/:id', ctrl.getApproval);
router.post('/:id/approve', ctrl.approve);
router.post('/:id/reject', ctrl.reject);

module.exports = router;

