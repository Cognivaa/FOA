const express = require('express');
const router = express.Router();
const ctrl = require('./employees.controller');
const { authenticate } = require('../../middleware/auth.middleware');
const { resolveTenant } = require('../../middleware/tenant.middleware');

router.use(authenticate, resolveTenant);

router.post('/', ctrl.createEmployee);
router.get('/', ctrl.listEmployees);
router.get('/:id', ctrl.getEmployee);
router.patch('/:id', ctrl.updateEmployee);
router.patch('/:id/status', ctrl.updateEmployeeStatus);
router.post('/:id/companies', ctrl.assignCompany);
router.delete('/:id/companies/:companyId', ctrl.removeCompany);
router.put('/:id/roles', ctrl.assignRoles);

module.exports = router;

