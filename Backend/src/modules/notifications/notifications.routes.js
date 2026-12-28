const express = require('express');
const router = express.Router();
const ctrl = require('./notifications.controller');
const { authenticate } = require('../../middleware/auth.middleware');

router.use(authenticate);

router.get('/', ctrl.listNotifications);
router.patch('/:id/read', ctrl.markAsRead);

module.exports = router;

