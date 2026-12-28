const express = require('express');
const router = express.Router();
const ctrl = require('./roles.controller');
const { authenticate } = require('../../middleware/auth.middleware');

router.use(authenticate);

router.get('/', ctrl.listPermissions);

module.exports = router;

