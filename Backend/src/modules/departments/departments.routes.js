const express = require('express');
const router = express.Router();
const ctrl = require('./departments.controller');
const { authenticate } = require('../../middleware/auth.middleware');
const { resolveTenant } = require('../../middleware/tenant.middleware');

router.use(authenticate, resolveTenant);

router.get('/', ctrl.listDepartments);
router.post('/', ctrl.createDepartment);
router.patch('/:id', ctrl.updateDepartment);

module.exports = router;

