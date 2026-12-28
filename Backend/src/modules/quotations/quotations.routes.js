const express = require('express');
const router = express.Router();
const ctrl = require('./quotations.controller');
const { authenticate } = require('../../middleware/auth.middleware');
const { resolveTenant } = require('../../middleware/tenant.middleware');

router.use(authenticate, resolveTenant);

router.post('/', ctrl.createQuotation);
router.get('/', ctrl.listQuotations);
router.get('/reports/summary', ctrl.getSummaryReport);
router.get('/:id', ctrl.getQuotation);
router.get('/:id/pdf', ctrl.downloadPDF);
router.get('/:id/docx', ctrl.downloadDocx);
router.patch('/:id', ctrl.updateQuotation);
router.delete('/:id', ctrl.deleteQuotation);
router.post('/:id/submit', ctrl.submitQuotation);
router.post('/:id/approve', ctrl.approveQuotation);
router.post('/:id/reject', ctrl.rejectQuotation);
router.post('/:id/send', ctrl.sendQuotation);
router.post('/:id/convert-to-project', ctrl.convertToProject);

module.exports = router;

