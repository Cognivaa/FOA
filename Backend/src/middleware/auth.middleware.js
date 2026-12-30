const jwt = require('jsonwebtoken');
const config = require('../config');
const prisma = require('../config/prisma');
const { unauthorized } = require('../utils/response');
const { getCachedContext } = require('../utils/context-cache');

/**
 * Verifies the JWT access token and attaches req.user
 */
const authenticate = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return unauthorized(res, 'Authentication token missing');
    }

    const token = authHeader.split(' ')[1];

    let decoded;
    try {
      decoded = jwt.verify(token, config.jwt.accessSecret);
    } catch (err) {
      return unauthorized(res, 'Invalid or expired token');
    }

    const user = await getCachedContext(`user:${decoded.userId}`, () =>
      prisma.user.findUnique({
        where: { id: decoded.userId },
        select: {
          id: true,
          name: true,
          email: true,
          status: true,
          isPlatformAdmin: true,
        },
      })
    );

    if (!user || user.status !== 'ACTIVE') {
      return unauthorized(res, 'User account is not active');
    }

    req.user = {
      ...user,
      organizationId: req.headers['x-organization-id'] || decoded.organizationId || null,
      companyId: req.headers['x-company-id'] || decoded.companyId || null,
    };
    next();
  } catch (err) {
    next(err);
  }
};

/**
 * Requires the user to be a platform-level super admin.
 * Must be used AFTER authenticate.
 */
const requirePlatformAdmin = (req, res, next) => {
  if (!req.user?.isPlatformAdmin) {
    return unauthorized(res, 'Platform admin access required');
  }
  next();
};

module.exports = { authenticate, requirePlatformAdmin };

