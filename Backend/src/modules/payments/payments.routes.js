const express = require('express');
const router = express.Router();
const ctrl = require('./payments.controller');
const { authenticate } = require('../../middleware/auth.middleware');
const { resolveTenant } = require('../../middleware/tenant.middleware');

router.use(authenticate, resolveTenant);

router.post('/', ctrl.receivePayment);
router.get('/', ctrl.listPayments);
router.get('/outstanding', ctrl.getOutstanding);
router.get('/:id', ctrl.getPayment);
router.get('/:id/pdf', ctrl.downloadPDF);
router.get('/:id/docx', ctrl.downloadDocx);
router.post('/:id/reverse', ctrl.reversePayment);

module.exports = router;

