const prisma = require('../config/prisma');
const { forbidden } = require('../utils/response');
const { getCachedContext } = require('../utils/context-cache');

/**
 * Resolves and validates the active company context.
 *
 * The companyId is read from:
 *   1. req.user.companyId  (set in JWT during login / switch-company)
 *   2. req.headers['x-company-id'] as fallback for multi-company sessions
 *
 * The companyId is NEVER trusted from req.body or req.query for mutations.
 * It is validated against the user's authorized company assignments.
 *
 * Attaches req.company to the request.
 */
const resolveCompany = async (req, res, next) => {
  try {
    const organizationId = req.organization?.id;
    const userId = req.user?.id;
    const companyId =
      req.user?.companyId || req.headers['x-company-id'];

    if (!companyId) {
      return forbidden(res, 'No active company context');
    }

    // Verify the user is assigned to this company within this org (without loading large base64 template settings)
    const assignment = await getCachedContext(
      `company:${organizationId}:${companyId}:${userId}`,
      () =>
        prisma.userCompanyAssignment.findUnique({
          where: {
            organizationId_companyId_userId: {
              organizationId,
              companyId,
              userId,
            },
          },
          select: {
            id: true,
            status: true,
            roleIds: true,
            company: {
              select: {
                id: true,
                companyName: true,
                companyCode: true,
                status: true,
              },
            },
          },
        })
    );

    if (!assignment || assignment.status !== 'ACTIVE') {
      return forbidden(res, 'You do not have access to this company');
    }

    if (assignment.company.status !== 'ACTIVE') {
      return forbidden(res, 'Company is inactive');
    }

    req.company = assignment.company;
    req.userRoleIds = assignment.roleIds;
    next();
  } catch (err) {
    next(err);
  }
};

module.exports = { resolveCompany };

