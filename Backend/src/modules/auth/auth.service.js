const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const prisma = require('../../config/prisma');
const config = require('../../config');
const { generateNumber } = require('../../utils/counter');

// ============================================================
// Token generation helpers
// ============================================================

const generateAccessToken = (payload) =>
  jwt.sign(payload, config.jwt.accessSecret, {
    expiresIn: config.jwt.accessExpiry,
  });

const generateRefreshToken = (payload) =>
  jwt.sign(
    { ...payload, jti: crypto.randomBytes(16).toString('hex') },
    config.jwt.refreshSecret,
    {
      expiresIn: config.jwt.refreshExpiry,
    }
  );

const hashToken = (token) =>
  crypto.createHash('sha256').update(token).digest('hex');

// ============================================================
// Registration
// ============================================================

/**
 * Register a new organization with an owner user.
 * All steps are wrapped in a single Prisma transaction.
 */
const register = async ({ organizationName, ownerName, email, phone, password }) => {
  // Check if email already exists
  const existingUser = await prisma.user.findUnique({ where: { email } });
  if (existingUser) {
    const err = new Error('An account with this email already exists');
    err.statusCode = 409;
    err.errorCode = 'DUPLICATE_EMAIL';
    throw err;
  }

  const passwordHash = await bcrypt.hash(password, 12);

  // Generate a URL-safe slug from org name
  const baseSlug = organizationName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

  // Ensure slug uniqueness
  const slugExists = await prisma.organization.findUnique({ where: { slug: baseSlug } });
  const slug = slugExists ? `${baseSlug}-${Date.now()}` : baseSlug;

  const result = await prisma.$transaction(async (tx) => {
    // 1. Create user
    const user = await tx.user.create({
      data: { name: ownerName, email, phone, passwordHash },
    });

    // 2. Create organization
    const organization = await tx.organization.create({
      data: {
        name: organizationName,
        slug,
        ownerUserId: user.id,
        email,
        phone,
      },
    });

    // 3. Create membership (org-level)
    await tx.membership.create({
      data: {
        organizationId: organization.id,
        userId: user.id,
        employeeCode: 'OWNER',
        designation: 'Organization Owner',
      },
    });

    // 4. Create a default company
    const defaultCompany = await tx.company.create({
      data: {
        organizationId: organization.id,
        companyName: organizationName,
        companyCode: 'MAIN',
        email,
        phone,
      },
    });

    // 5. Create system roles
    const adminRole = await tx.role.create({
      data: {
        organizationId: organization.id,
        name: 'Organization Admin',
        description: 'Full access to all modules',
        scope: 'ORGANIZATION',
        isSystemRole: true,
      },
    });

    // 6. Assign owner to default company with admin role
    await tx.userCompanyAssignment.create({
      data: {
        organizationId: organization.id,
        companyId: defaultCompany.id,
        userId: user.id,
        roleIds: [adminRole.id],
        isDefaultCompany: true,
      },
    });

    // 7. Create default organization settings
    await tx.organizationSettings.create({
      data: { organizationId: organization.id },
    });

    // 8. Create billing configuration defaults
    await tx.billingConfiguration.create({
      data: {
        organizationId: organization.id,
        companyId: defaultCompany.id,
      },
    });

    // 9. Seed default permission codes and assign all to admin role
    // (Permissions are seeded separately via seed script; here we link existing ones)
    const allPermissions = await tx.permission.findMany({ select: { id: true } });
    if (allPermissions.length > 0) {
      await tx.rolePermission.createMany({
        data: allPermissions.map((p) => ({
          organizationId: organization.id,
          roleId: adminRole.id,
          permissionId: p.id,
        })),
        skipDuplicates: true,
      });
    }

    return { user, organization, defaultCompany };
  });

  // Issue tokens
  const tokenPayload = {
    userId: result.user.id,
    organizationId: result.organization.id,
    companyId: result.defaultCompany.id,
  };
  const accessToken = generateAccessToken(tokenPayload);
  const refreshToken = generateRefreshToken({ userId: result.user.id });

  // Store hashed refresh token
  const refreshExpiry = new Date();
  refreshExpiry.setDate(refreshExpiry.getDate() + 30);
  await prisma.refreshToken.create({
    data: {
      userId: result.user.id,
      tokenHash: hashToken(refreshToken),
      expiresAt: refreshExpiry,
    },
  });

  return {
    user: {
      id: result.user.id,
      name: result.user.name,
      email: result.user.email,
    },
    organization: {
      id: result.organization.id,
      name: result.organization.name,
      slug: result.organization.slug,
    },
    company: {
      id: result.defaultCompany.id,
      companyName: result.defaultCompany.companyName,
    },
    accessToken,
    refreshToken,
  };
};

// ============================================================
// Login
// ============================================================

const login = async ({ email, password, organizationId, companyId }) => {
  const normalizedEmail = typeof email === 'string' ? email.trim() : '';
  const user = await prisma.user.findFirst({
    where: { email: { equals: normalizedEmail, mode: 'insensitive' } },
  });

  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    const err = new Error('Invalid email or password');
    err.statusCode = 401;
    err.errorCode = 'INVALID_CREDENTIALS';
    throw err;
  }

  if (user.status !== 'ACTIVE') {
    const err = new Error('Your account has been suspended');
    err.statusCode = 403;
    err.errorCode = 'ACCOUNT_SUSPENDED';
    throw err;
  }

  // Find user's default or first membership
  const membership = await prisma.membership.findFirst({
    where: {
      userId: user.id,
      organizationId: organizationId || undefined,
      status: 'ACTIVE',
    },
    include: { organization: { select: { id: true, status: true } } },
  });

  if (!membership || membership.organization.status !== 'ACTIVE') {
    const err = new Error('No active organization found for this account');
    err.statusCode = 403;
    err.errorCode = 'NO_ACTIVE_ORG';
    throw err;
  }

  // Find default company assignment
  const assignment = await prisma.userCompanyAssignment.findFirst({
    where: {
      organizationId: membership.organizationId,
      userId: user.id,
      companyId: companyId || undefined,
      status: 'ACTIVE',
    },
    orderBy: { isDefaultCompany: 'desc' },
  });

  const activeCompanyId = assignment?.companyId || null;

  const tokenPayload = {
    userId: user.id,
    organizationId: membership.organizationId,
    companyId: activeCompanyId,
  };

  const accessToken = generateAccessToken(tokenPayload);
  const refreshToken = generateRefreshToken({ userId: user.id });

  const refreshExpiry = new Date();
  refreshExpiry.setDate(refreshExpiry.getDate() + 30);
  await prisma.refreshToken.create({
    data: {
      userId: user.id,
      tokenHash: hashToken(refreshToken),
      expiresAt: refreshExpiry,
    },
  });

  return {
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      mustChangePassword: Boolean(user.mustChangePassword),
    },
    organizationId: membership.organizationId,
    companyId: activeCompanyId,
    accessToken,
    refreshToken,
  };
};

// ============================================================
// Logout
// ============================================================

const logout = async (refreshToken) => {
  if (!refreshToken) return;
  await prisma.refreshToken.updateMany({
    where: { tokenHash: hashToken(refreshToken) },
    data: { revoked: true },
  });
};

// ============================================================
// Refresh token
// ============================================================

const refresh = async (refreshToken) => {
  let decoded;
  try {
    decoded = jwt.verify(refreshToken, config.jwt.refreshSecret);
  } catch {
    const err = new Error('Invalid or expired refresh token');
    err.statusCode = 401;
    throw err;
  }

  const stored = await prisma.refreshToken.findUnique({
    where: { tokenHash: hashToken(refreshToken) },
  });

  if (!stored || stored.revoked || stored.expiresAt < new Date()) {
    const err = new Error('Refresh token is invalid or expired');
    err.statusCode = 401;
    throw err;
  }

  // Rotate: revoke old, issue new
  await prisma.refreshToken.update({
    where: { id: stored.id },
    data: { revoked: true },
  });

  const user = await prisma.user.findUnique({
    where: { id: decoded.userId },
    select: { id: true },
  });

  // Find current org/company from latest membership
  const membership = await prisma.membership.findFirst({
    where: { userId: user.id, status: 'ACTIVE' },
    orderBy: { createdAt: 'asc' },
  });

  const assignment = await prisma.userCompanyAssignment.findFirst({
    where: { userId: user.id, status: 'ACTIVE', isDefaultCompany: true },
  });

  const tokenPayload = {
    userId: user.id,
    organizationId: membership?.organizationId,
    companyId: assignment?.companyId,
  };

  const newAccessToken = generateAccessToken(tokenPayload);
  const newRefreshToken = generateRefreshToken({ userId: user.id });

  const refreshExpiry = new Date();
  refreshExpiry.setDate(refreshExpiry.getDate() + 30);
  await prisma.refreshToken.create({
    data: {
      userId: user.id,
      tokenHash: hashToken(newRefreshToken),
      expiresAt: refreshExpiry,
    },
  });

  return { accessToken: newAccessToken, refreshToken: newRefreshToken };
};

// ============================================================
// Get current user profile
// ============================================================

const getMe = async (userId) => {
  return prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      status: true,
      mustChangePassword: true,
      createdAt: true,
      memberships: {
        where: { status: 'ACTIVE' },
        select: {
          organization: { select: { id: true, name: true, slug: true } },
          designation: true,
          employeeCode: true,
        },
      },
    },
  });
};

// ============================================================
// Switch company
// ============================================================

const switchCompany = async (userId, organizationId, companyId) => {
  const assignment = await prisma.userCompanyAssignment.findUnique({
    where: {
      organizationId_companyId_userId: { organizationId, companyId, userId },
    },
    include: { company: { select: { id: true, companyName: true, status: true } } },
  });

  if (!assignment || assignment.status !== 'ACTIVE') {
    const err = new Error('You do not have access to this company');
    err.statusCode = 403;
    throw err;
  }

  const tokenPayload = { userId, organizationId, companyId };
  const accessToken = generateAccessToken(tokenPayload);
  const refreshToken = generateRefreshToken({ userId });

  const refreshExpiry = new Date();
  refreshExpiry.setDate(refreshExpiry.getDate() + 30);
  await prisma.refreshToken.create({
    data: { userId, tokenHash: hashToken(refreshToken), expiresAt: refreshExpiry },
  });

  return {
    company: assignment.company,
    accessToken,
    refreshToken,
  };
};

// ============================================================
// Password Reset & Change Password
// ============================================================

const validatePasswordStrength = (password) => {
  if (
    typeof password !== 'string' ||
    password.length < 8 ||
    !/[A-Z]/.test(password) ||
    !/[0-9]/.test(password)
  ) {
    const err = new Error(
      'Password must be at least 8 characters and include at least 1 uppercase letter and 1 number'
    );
    err.statusCode = 422;
    err.errorCode = 'VALIDATION_ERROR';
    throw err;
  }
};

const forgotPassword = async ({ email }) => {
  const normalizedEmail = typeof email === 'string' ? email.trim() : '';
  if (!normalizedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
    const err = new Error('Please provide a valid email address');
    err.statusCode = 400;
    err.errorCode = 'INVALID_EMAIL';
    throw err;
  }

  const user = await prisma.user.findFirst({
    where: { email: { equals: normalizedEmail, mode: 'insensitive' } },
    select: { id: true, email: true, status: true },
  });

  // Avoid revealing whether an email is registered
  if (!user || user.status !== 'ACTIVE') {
    return null;
  }

  const rawToken = crypto.randomBytes(32).toString('hex');
  const expiresAt = new Date(Date.now() + 30 * 60 * 1000); // 30 minutes

  await prisma.$transaction([
    prisma.passwordResetToken.updateMany({
      where: { userId: user.id, used: false },
      data: { used: true },
    }),
    prisma.passwordResetToken.create({
      data: {
        userId: user.id,
        tokenHash: hashToken(rawToken),
        expiresAt,
      },
    }),
  ]);

  const resetUrl = `${config.cors.frontendUrl}/reset-password?token=${rawToken}`;

  // Dev/non-SMTP fallback so local environments without an email server can test resets
  if (config.env !== 'production' && !config.email.host) {
    console.log(`🔑 Password reset link for ${user.email}: ${resetUrl}`);
    return {
      devResetToken: rawToken,
      devResetUrl: resetUrl,
      expiresAt,
    };
  }

  return null;
};

const resetPassword = async ({ token, newPassword }) => {
  const rawToken = typeof token === 'string' ? token.trim() : '';
  if (!rawToken) {
    const err = new Error('Reset token is required');
    err.statusCode = 400;
    err.errorCode = 'INVALID_RESET_TOKEN';
    throw err;
  }

  validatePasswordStrength(newPassword);

  const tokenRecord = await prisma.passwordResetToken.findUnique({
    where: { tokenHash: hashToken(rawToken) },
  });

  if (!tokenRecord || tokenRecord.used || tokenRecord.expiresAt <= new Date()) {
    const err = new Error('Password reset link is invalid or has expired');
    err.statusCode = 400;
    err.errorCode = 'INVALID_RESET_TOKEN';
    throw err;
  }

  const user = await prisma.user.findUnique({
    where: { id: tokenRecord.userId },
    select: { id: true, status: true },
  });

  if (!user || user.status !== 'ACTIVE') {
    const err = new Error('User account is not active');
    err.statusCode = 403;
    err.errorCode = 'ACCOUNT_SUSPENDED';
    throw err;
  }

  const passwordHash = await bcrypt.hash(newPassword, 12);

  await prisma.$transaction([
    prisma.user.update({
      where: { id: user.id },
      data: { passwordHash, mustChangePassword: false },
    }),
    prisma.passwordResetToken.updateMany({
      where: { userId: user.id, used: false },
      data: { used: true },
    }),
    prisma.refreshToken.updateMany({
      where: { userId: user.id, revoked: false },
      data: { revoked: true },
    }),
  ]);
};

const changePassword = async (userId, { currentPassword, newPassword }) => {
  if (typeof currentPassword !== 'string' || !currentPassword) {
    const err = new Error('Current password is required');
    err.statusCode = 400;
    err.errorCode = 'VALIDATION_ERROR';
    throw err;
  }

  validatePasswordStrength(newPassword);

  if (currentPassword === newPassword) {
    const err = new Error('New password must be different from your current password');
    err.statusCode = 400;
    err.errorCode = 'SAME_PASSWORD';
    throw err;
  }

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, passwordHash: true },
  });

  if (!user || !(await bcrypt.compare(currentPassword, user.passwordHash))) {
    const err = new Error('Current password is incorrect');
    err.statusCode = 400;
    err.errorCode = 'INVALID_CURRENT_PASSWORD';
    throw err;
  }

  const passwordHash = await bcrypt.hash(newPassword, 12);

  await prisma.user.update({
    where: { id: user.id },
    data: { passwordHash, mustChangePassword: false },
  });
};

module.exports = {
  register,
  login,
  logout,
  refresh,
  getMe,
  switchCompany,
  forgotPassword,
  resetPassword,
  changePassword,
};

