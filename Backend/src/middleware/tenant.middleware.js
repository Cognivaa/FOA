const prisma = require('../config/prisma');
const { unauthorized, forbidden } = require('../utils/response');
const { getCachedContext } = require('../utils/context-cache');

/**
 * Resolves the active organization from the authenticated user's JWT claims.
 * Attaches req.organization and req.orgSettings to the request.
 *
 * The organizationId is read from the JWT payload (set during login /
 * switch-organization). It is NEVER accepted from the request body or query.
 */
const resolveTenant = async (req, res, next) => {
  try {
    const organizationId = req.user?.organizationId;

    if (!organizationId) {
      return unauthorized(res, 'No active organization context');
    }

    const cacheKey = `tenant:${organizationId}:${req.user.isPlatformAdmin ? 'admin' : req.user.id}`;
    const organization = await getCachedContext(cacheKey, () =>
      prisma.organization.findUnique({
        where: { id: organizationId },
        select: {
          id: true,
          name: true,
          slug: true,
          status: true,
          organizationSettings: true,
          ...(req.user.isPlatformAdmin
            ? {}
            : {
                memberships: {
                  where: { userId: req.user.id },
                  take: 1,
                },
              }),
        },
      })
    );

    if (!organization) {
      return unauthorized(res, 'Organization not found');
    }

    if (organization.status !== 'ACTIVE') {
      return forbidden(res, 'Organization account is suspended or inactive');
    }

    // Verify user belongs to this organization (unless platform admin)
    if (!req.user.isPlatformAdmin) {
      const membership = organization.memberships?.[0];
      if (!membership || membership.status !== 'ACTIVE') {
        return forbidden(res, 'You do not belong to this organization or your membership is inactive');
      }
      req.membership = membership;
    }

    req.organization = organization;
    req.orgSettings = organization.organizationSettings;
    next();
  } catch (err) {
    next(err);
  }
};

module.exports = { resolveTenant };

