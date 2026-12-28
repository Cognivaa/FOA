const express = require('express');
const router = express.Router();
const ctrl = require('./clients.controller');
const { authenticate } = require('../../middleware/auth.middleware');
const { resolveTenant } = require('../../middleware/tenant.middleware');

router.use(authenticate, resolveTenant);

router.get('/', ctrl.listClients);
router.post('/', ctrl.createClient);
router.get('/:id', ctrl.getClient);
router.patch('/:id', ctrl.updateClient);

module.exports = router;

