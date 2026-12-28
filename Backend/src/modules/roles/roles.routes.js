const express = require('express');
const router = express.Router();
const ctrl = require('./roles.controller');
const { authenticate } = require('../../middleware/auth.middleware');
const { resolveTenant } = require('../../middleware/tenant.middleware');

router.use(authenticate, resolveTenant);

router.get('/', ctrl.listRoles);
router.post('/', ctrl.createRole);
router.get('/:id', ctrl.getRole);
router.patch('/:id', ctrl.updateRole);
router.delete('/:id', ctrl.deleteRole);
router.put('/:id/permissions', ctrl.configurePermissions);

module.exports = router;

