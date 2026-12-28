const express = require('express');
const router = express.Router();
const multer = require('multer');
const ctrl = require('./companies.controller');
const { authenticate } = require('../../middleware/auth.middleware');
const { resolveTenant } = require('../../middleware/tenant.middleware');

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 15 * 1024 * 1024 },
});

router.use(authenticate, resolveTenant);

// Template sample routes (before :id)
router.get('/quotation-template/sample', ctrl.downloadSampleTemplate);
router.get('/bill-template/sample', ctrl.downloadSampleBillTemplate);
router.get('/receipt-template/sample', ctrl.downloadSampleReceiptTemplate);
router.get('/offer-template/sample', ctrl.downloadSampleOfferTemplate);
router.get('/joining-template/sample', ctrl.downloadSampleJoiningTemplate);

router.get('/', ctrl.listCompanies);
router.post('/', ctrl.createCompany);
router.get('/:id', ctrl.getCompany);
router.patch('/:id', ctrl.updateCompany);
router.patch('/:id/status', ctrl.updateCompanyStatus);
router.get('/:id/settings', ctrl.getCompanySettings);
router.patch('/:id/settings', ctrl.updateCompanySettings);

// Company-specific Word Quotation template routes
router.get('/:id/quotation-template', ctrl.downloadQuotationTemplate);
router.get('/:id/quotation-template/preview', ctrl.previewQuotationTemplate);
router.post('/:id/quotation-template', upload.single('template'), ctrl.uploadQuotationTemplate);
router.delete('/:id/quotation-template', ctrl.deleteQuotationTemplate);

// Company-specific Word Bill / Invoice template routes (SEPARATE from quotation)
router.get('/:id/bill-template', ctrl.downloadBillTemplate);
router.get('/:id/bill-template/preview', ctrl.previewBillTemplate);
router.post('/:id/bill-template', upload.single('template'), ctrl.uploadBillTemplate);
router.delete('/:id/bill-template', ctrl.deleteBillTemplate);

// Company-specific Word Receipt template routes (SEPARATE from quotation and bill)
router.get('/:id/receipt-template', ctrl.downloadReceiptTemplate);
router.get('/:id/receipt-template/preview', ctrl.previewReceiptTemplate);
router.post('/:id/receipt-template', upload.single('template'), ctrl.uploadReceiptTemplate);
router.delete('/:id/receipt-template', ctrl.deleteReceiptTemplate);

// Company-specific Word Offer Letter & Joining Letter template routes
router.get('/:id/offer-template', ctrl.downloadOfferTemplate);
router.get('/:id/offer-template/preview', ctrl.previewOfferTemplate);
router.post('/:id/offer-template', upload.single('template'), ctrl.uploadOfferTemplate);
router.delete('/:id/offer-template', ctrl.deleteOfferTemplate);

router.get('/:id/joining-template', ctrl.downloadJoiningTemplate);
router.get('/:id/joining-template/preview', ctrl.previewJoiningTemplate);
router.post('/:id/joining-template', upload.single('template'), ctrl.uploadJoiningTemplate);
router.delete('/:id/joining-template', ctrl.deleteJoiningTemplate);

module.exports = router;

