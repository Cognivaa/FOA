const express = require('express');
const router = express.Router();
const ctrl = require('./auth.controller');
const { authenticate } = require('../../middleware/auth.middleware');

// Public routes
router.post('/register', ctrl.register);
router.post('/login', ctrl.login);
router.post('/logout', ctrl.logout);
router.post('/refresh-token', ctrl.refreshToken);
router.post('/forgot-password', ctrl.forgotPassword);
router.post('/reset-password', ctrl.resetPassword);

// Protected routes (require valid access token)
router.get('/me', authenticate, ctrl.getMe);
router.get('/my-organizations', authenticate, ctrl.getMyOrganizations);
router.get('/companies', authenticate, ctrl.getAuthorizedCompanies);
router.post('/switch-company', authenticate, ctrl.switchCompany);
router.post('/change-password', authenticate, ctrl.changePassword);

module.exports = router;

