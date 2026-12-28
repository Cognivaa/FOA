const express = require('express');
const router = express.Router();
const ctrl = require('./hr-letters.controller');
const { authenticate } = require('../../middleware/auth.middleware');
const { resolveTenant } = require('../../middleware/tenant.middleware');
const { resolveCompany } = require('../../middleware/company.middleware');

// Public candidate acceptance routes (secured by unguessable acceptanceToken)
router.get('/public/offer/:token', ctrl.getPublicOffer);
router.post('/public/offer/:token/accept', ctrl.acceptPublicOffer);
router.post('/public/offer/:token/reject', ctrl.rejectPublicOffer);

// Authenticated company-scoped routes
router.use(authenticate, resolveTenant, resolveCompany);

// Offer Letters
router.get('/offers', ctrl.listOffers);
router.post('/offers', ctrl.createOffer);
router.get('/offers/:id', ctrl.getOffer);
router.patch('/offers/:id', ctrl.updateOffer);
router.post('/offers/:id/send', ctrl.sendOffer);
router.post('/offers/:id/cancel', ctrl.cancelOffer);
router.post('/offers/:id/accept', ctrl.acceptOffer);
router.post('/offers/:id/reject', ctrl.rejectOffer);
router.get('/offers/:id/pdf', ctrl.downloadOfferPDF);
router.get('/offers/:id/docx', ctrl.downloadOfferDocx);

// Joining Letters
router.get('/joining-letters', ctrl.listJoiningLetters);
router.post('/joining-letters', ctrl.createJoiningLetter);
router.get('/joining-letters/:id', ctrl.getJoiningLetter);
router.patch('/joining-letters/:id', ctrl.updateJoiningLetter);
router.post('/joining-letters/:id/issue', ctrl.issueJoiningLetter);
router.post('/joining-letters/:id/acknowledge', ctrl.acknowledgeJoiningLetter);
router.get('/joining-letters/:id/pdf', ctrl.downloadJoiningLetterPDF);
router.get('/joining-letters/:id/docx', ctrl.downloadJoiningLetterDocx);

module.exports = router;
