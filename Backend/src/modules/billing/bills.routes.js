const express = require('express');
const router = express.Router();
const ctrl = require('./bills.controller');
const { authenticate } = require('../../middleware/auth.middleware');
const { resolveTenant } = require('../../middleware/tenant.middleware');

router.use(authenticate, resolveTenant);

router.post('/', ctrl.createBill);
router.get('/', ctrl.listBills);
router.get('/:id', ctrl.getBill);
router.get('/:id/pdf', ctrl.downloadPDF);
router.get('/:id/docx', ctrl.downloadDocx);
router.get('/:id/summary', ctrl.getSummary);
router.post('/:id/submit', ctrl.submitBill);
router.post('/:id/approve', ctrl.approveBill);
router.post('/:id/cancel', ctrl.cancelBill);

module.exports = router;

