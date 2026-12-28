const express = require('express');
const router = express.Router();
const ctrl = require('./work-categories.controller');
const { authenticate } = require('../../middleware/auth.middleware');
const { resolveTenant } = require('../../middleware/tenant.middleware');

router.use(authenticate, resolveTenant);

router.get('/', ctrl.listCategories);
router.post('/', ctrl.createCategory);
router.patch('/:id', ctrl.updateCategory);

module.exports = router;

