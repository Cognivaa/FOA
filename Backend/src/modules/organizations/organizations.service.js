const prisma = require('../../config/prisma');

const getCurrentOrganization = async (organizationId) => {
  const org = await prisma.organization.findUnique({
    where: { id: organizationId },
    include: {
      subscription: { include: { plan: true } },
      organizationSettings: true,
      companies: {
        where: { status: 'ACTIVE' },
        select: {
          id: true,
          companyName: true,
          companyCode: true,
          status: true,
        },
      },
      _count: {
        select: {
          companies: true,
          memberships: true,
          projects: true,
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

const updateCurrentOrganization = async (organizationId, data) => {
  return prisma.organization.update({
    where: { id: organizationId },
    data,
  });
};

module.exports = {
  getCurrentOrganization,
  updateCurrentOrganization,
};

