const express = require('express');
const router = express.Router();
const ctrl = require('./tax-configurations.controller');
const { authenticate } = require('../../middleware/auth.middleware');
const { resolveTenant } = require('../../middleware/tenant.middleware');

router.use(authenticate, resolveTenant);

router.get('/', ctrl.listTaxConfigs);
router.post('/', ctrl.createTaxConfig);
router.patch('/:id', ctrl.updateTaxConfig);

module.exports = router;

