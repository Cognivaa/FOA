const express = require('express');
const router = express.Router();
const ctrl = require('./projects.controller');
const { authenticate } = require('../../middleware/auth.middleware');
const { resolveTenant } = require('../../middleware/tenant.middleware');

router.use(authenticate, resolveTenant);

router.post('/', ctrl.createProject);
router.get('/', ctrl.listProjects);
router.get('/:id', ctrl.getProject);
router.patch('/:id', ctrl.updateProject);
router.patch('/:id/status', ctrl.updateStatus);

// Phase sub-routes
router.post('/:id/phases', ctrl.createPhase);
router.get('/:id/phases', ctrl.listPhases);
router.patch('/:id/phases/:phaseId', ctrl.updatePhase);

module.exports = router;

