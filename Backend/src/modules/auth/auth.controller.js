const authService = require('./auth.service');
const {
  registerSchema,
  loginSchema,
  refreshSchema,
  switchCompanySchema,
  changePasswordSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
} = require('./auth.validator');
const { success, created, badRequest } = require('../../utils/response');

const register = async (req, res, next) => {
  try {
    const data = registerSchema.parse(req.body);
    const result = await authService.register(data);
    return created(res, 'Organization registered successfully', result);
  } catch (err) {
    next(err);
  }
};

const login = async (req, res, next) => {
  try {
    const data = loginSchema.parse(req.body);
    const result = await authService.login(data);
    return success(res, 'Login successful', result);
  } catch (err) {
    next(err);
  }
};

const logout = async (req, res, next) => {
  try {
    const { refreshToken } = req.body;
    await authService.logout(refreshToken);
    return success(res, 'Logged out successfully');
  } catch (err) {
    next(err);
  }
};

const refreshToken = async (req, res, next) => {
  try {
    const { refreshToken } = refreshSchema.parse(req.body);
    const tokens = await authService.refresh(refreshToken);
    return success(res, 'Token refreshed', tokens);
  } catch (err) {
    next(err);
  }
};

const getMe = async (req, res, next) => {
  try {
    const user = await authService.getMe(req.user.id);
    return success(res, 'Profile retrieved', user);
  } catch (err) {
    next(err);
  }
};

const getMyOrganizations = async (req, res, next) => {
  try {
    const prisma = require('../../config/prisma');
    const memberships = await prisma.membership.findMany({
      where: { userId: req.user.id, status: 'ACTIVE' },
      include: {
        organization: { select: { id: true, name: true, slug: true, status: true } },
      },
    });
    return success(res, 'Organizations retrieved', memberships);
  } catch (err) {
    next(err);
  }
};

const getAuthorizedCompanies = async (req, res, next) => {
  try {
    const prisma = require('../../config/prisma');
    const assignments = await prisma.userCompanyAssignment.findMany({
      where: {
        userId: req.user.id,
        organizationId: req.user.organizationId,
        status: 'ACTIVE',
      },
      include: {
        company: {
          select: {
            id: true,
            companyName: true,
            companyCode: true,
            status: true,
          },
        },
      },
    });
    return success(res, 'Companies retrieved', assignments);
  } catch (err) {
    next(err);
  }
};

const switchCompany = async (req, res, next) => {
  try {
    const { organizationId, companyId } = switchCompanySchema.parse(req.body);
    const result = await authService.switchCompany(
      req.user.id,
      organizationId,
      companyId
    );
    return success(res, 'Company switched successfully', result);
  } catch (err) {
    next(err);
  }
};

const forgotPassword = async (req, res, next) => {
  try {
    const { email } = forgotPasswordSchema.parse(req.body);
    const result = await authService.forgotPassword({ email });
    return success(
      res,
      'If an account with that email exists, password reset instructions have been generated',
      result
    );
  } catch (err) {
    next(err);
  }
};

const resetPassword = async (req, res, next) => {
  try {
    const { token, newPassword } = resetPasswordSchema.parse(req.body);
    await authService.resetPassword({ token, newPassword });
    return success(res, 'Password has been reset successfully');
  } catch (err) {
    next(err);
  }
};

const changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = changePasswordSchema.parse(req.body);
    await authService.changePassword(req.user.id, { currentPassword, newPassword });
    return success(res, 'Password changed successfully');
  } catch (err) {
    next(err);
  }
};

module.exports = {
  register,
  login,
  logout,
  refreshToken,
  getMe,
  getMyOrganizations,
  getAuthorizedCompanies,
  switchCompany,
  forgotPassword,
  resetPassword,
  changePassword,
};

