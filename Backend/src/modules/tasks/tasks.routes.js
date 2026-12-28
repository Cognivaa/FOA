const express = require('express');
const router = express.Router();
const ctrl = require('./tasks.controller');
const { authenticate } = require('../../middleware/auth.middleware');
const { resolveTenant } = require('../../middleware/tenant.middleware');

router.use(authenticate, resolveTenant);

router.post('/', ctrl.createTask);
router.get('/', ctrl.listTasks);
router.get('/:id', ctrl.getTask);
router.patch('/:id', ctrl.updateTask);
router.patch('/:id/progress', ctrl.updateProgress);
router.patch('/:id/status', ctrl.updateStatus);
router.post('/:id/assign', ctrl.assignEmployees);
router.post('/:id/comments', ctrl.addComment);

module.exports = router;

