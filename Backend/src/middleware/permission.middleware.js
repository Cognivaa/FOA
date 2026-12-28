const prisma = require('../config/prisma');
const { forbidden } = require('../utils/response');

/**
 * Checks whether the authenticated user has the given permission code
 * within their current organization and company context.
 *
 * Usage:
 *   router.post('/bills', authenticate, resolveTenant, resolveCompany,
 *     authorize('billing.create'), handler)
 *
 * @param {string} permissionCode - e.g. 'billing.create'
 * @param {object} options
 * @param {boolean} [options.requireCompanyAccess] - company context must be set
 * @param {boolean} [options.requireProjectAccess] - future: check project membership
 */
const authorize = (permissionCode, options = {}) => {
  return async (req, res, next) => {
    try {
      const organizationId = req.organization?.id;
      const roleIds = req.userRoleIds || [];

      if (!organizationId || roleIds.length === 0) {
        return forbidden(res, 'Insufficient permissions');
      }

      // Fetch the permission id for this code
      const permission = await prisma.permission.findUnique({
        where: { code: permissionCode },
        select: { id: true },
      });

      if (!permission) {
        // Unknown permission code — deny by default
        return forbidden(res, `Unknown permission: ${permissionCode}`);
      }

      // Check if any of the user's roles have this permission
      const granted = await prisma.rolePermission.findFirst({
        where: {
          organizationId,
          roleId: { in: roleIds },
          permissionId: permission.id,
        },
      });

      if (!granted) {
        return forbidden(res, 'You do not have permission to perform this action');
      }

      // Optional extra context checks
      if (options.requireCompanyAccess && !req.company) {
        return forbidden(res, 'Company context required for this action');
      }

      next();
    } catch (err) {
      next(err);
    }
  };
};

module.exports = { authorize };

