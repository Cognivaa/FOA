const prisma = require('../../config/prisma');

const getDashboardStats = async () => {
  const [totalOrganizations, totalUsers, activeSubscriptions, totalCompanies] =
    await Promise.all([
      prisma.organization.count(),
      prisma.user.count(),
      prisma.subscription.count({ where: { status: 'ACTIVE' } }),
      prisma.company.count(),
    ]);

  return {
    totalOrganizations,
    totalUsers,
    activeSubscriptions,
    totalCompanies,
  };
};

const listOrganizations = async ({ skip, take, search, status }) => {
  const where = {};
  if (status) where.status = status;
  if (search) {
    where.OR = [
      { name: { contains: search, mode: 'insensitive' } },
      { slug: { contains: search, mode: 'insensitive' } },
      { email: { contains: search, mode: 'insensitive' } },
    ];
  }

  const [total, data] = await Promise.all([
    prisma.organization.count({ where }),
    prisma.organization.findMany({
      where,
      skip,
      take,
      orderBy: { createdAt: 'desc' },
      include: {
        subscription: {
          include: { plan: { select: { id: true, name: true, price: true } } },
        },
        _count: {
          select: {
            companies: true,
            memberships: true,
            projects: true,
          },
        },
      },
    }),
  ]);

  return { total, data };
};

const getOrganizationDetails = async (id) => {
  const org = await prisma.organization.findUnique({
    where: { id },
    include: {
      subscription: { include: { plan: true } },
      companies: true,
      organizationSettings: true,
      _count: {
        select: {
          memberships: true,
          projects: true,
          bills: true,
          clients: true,
        },
      },
    },
  });

  if (!org) {
    const error = new Error('Organization not found');
    error.statusCode = 404;
    throw error;
  }

  return org;
};

const updateOrganizationStatus = async (id, status) => {
  return prisma.organization.update({
    where: { id },
    data: { status },
  });
};

const listPlans = async () => {
  return prisma.subscriptionPlan.findMany({
    orderBy: { price: 'asc' },
  });
};

const createPlan = async (data) => {
  return prisma.subscriptionPlan.create({ data });
};

const updatePlan = async (id, data) => {
  return prisma.subscriptionPlan.update({
    where: { id },
    data,
  });
};

const assignSubscription = async (organizationId, { planId, status, startDate, endDate }) => {
  const org = await prisma.organization.findUnique({ where: { id: organizationId } });
  if (!org) {
    const err = new Error('Organization not found');
    err.statusCode = 404;
    throw err;
  }

  const plan = await prisma.subscriptionPlan.findUnique({ where: { id: planId } });
  if (!plan) {
    const err = new Error('Subscription plan not found');
    err.statusCode = 404;
    throw err;
  }

  const start = startDate ? new Date(startDate) : new Date();
  const end = endDate ? new Date(endDate) : null;

  return prisma.subscription.upsert({
    where: { organizationId },
    update: {
      planId,
      status,
      startDate: start,
      endDate: end,
    },
    create: {
      organizationId,
      planId,
      status,
      startDate: start,
      endDate: end,
    },
    include: { plan: true },
  });
};

const listPlatformAuditLogs = async ({ skip, take }) => {
  const [total, data] = await Promise.all([
    prisma.auditLog.count(),
    prisma.auditLog.findMany({
      skip,
      take,
      orderBy: { createdAt: 'desc' },
      include: {
        organization: { select: { id: true, name: true, slug: true } },
        user: { select: { id: true, name: true, email: true } },
      },
    }),
  ]);

  return { total, data };
};

module.exports = {
  getDashboardStats,
  listOrganizations,
  getOrganizationDetails,
  updateOrganizationStatus,
  listPlans,
  createPlan,
  updatePlan,
  assignSubscription,
  listPlatformAuditLogs,
};

