const express = require('express');
const router = express.Router();
const ctrl = require('./tasks.controller');
const { authenticate } = require('../../middleware/auth.middleware');
const { resolveTenant } = require('../../middleware/tenant.middleware');

router.use(authenticate, resolveTenant);

// Middleware to enforce workType = 'INTERNAL'
const enforceInternal = (req, res, next) => {
  req.query.workType = 'INTERNAL';
  if (req.body) req.body.workType = 'INTERNAL';
  next();
};

router.post('/', enforceInternal, ctrl.createTask);
router.get('/', enforceInternal, ctrl.listTasks);
router.get('/:id', ctrl.getTask);
router.patch('/:id', ctrl.updateTask);
router.patch('/:id/progress', ctrl.updateProgress);
router.patch('/:id/status', ctrl.updateStatus);
router.post('/:id/assign', ctrl.assignEmployees);
router.post('/:id/comments', ctrl.addComment);

module.exports = router;

