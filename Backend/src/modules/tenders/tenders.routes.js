const express = require('express');
const router = express.Router();
const ctrl = require('./tenders.controller');
const { authenticate } = require('../../middleware/auth.middleware');
const { resolveTenant } = require('../../middleware/tenant.middleware');

router.use(authenticate, resolveTenant);

router.post('/', ctrl.createTender);
router.get('/', ctrl.listTenders);
router.get('/reports/summary', ctrl.getSummaryReport);
router.get('/:id', ctrl.getTender);
router.patch('/:id', ctrl.updateTender);
router.post('/:id/submit', ctrl.submitTender);
router.post('/:id/record-result', ctrl.recordResult);
router.post('/:id/convert-to-project', ctrl.convertToProject);

module.exports = router;

