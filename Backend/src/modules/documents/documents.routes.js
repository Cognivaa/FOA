const express = require('express');
const router = express.Router();
const ctrl = require('./documents.controller');
const { authenticate } = require('../../middleware/auth.middleware');
const { resolveTenant } = require('../../middleware/tenant.middleware');

router.use(authenticate, resolveTenant);

router.post('/presign-upload', ctrl.getPresignedUpload);
router.get('/:id/download-url', ctrl.getPresignedDownload);
router.post('/complete', ctrl.registerDocument);
router.get('/:id', ctrl.getDocument);
router.delete('/:id', ctrl.deleteDocument);

module.exports = router;

