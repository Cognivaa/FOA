const prisma = require('../../config/prisma');

const listTaxConfigs = async (organizationId, companyId) => {
  const where = { organizationId, status: 'ACTIVE' };
  if (companyId) {
    where.OR = [{ companyId }, { companyId: null }];
  }

  return prisma.taxConfiguration.findMany({
    where,
    orderBy: { createdAt: 'desc' },
  });
};

const createTaxConfig = async (organizationId, data) => {
  return prisma.taxConfiguration.create({
    data: {
      ...data,
      organizationId,
      effectiveFrom: data.effectiveFrom ? new Date(data.effectiveFrom) : null,
      effectiveTo: data.effectiveTo ? new Date(data.effectiveTo) : null,
      status: 'ACTIVE',
    },
  });
};

const updateTaxConfig = async (organizationId, taxConfigId, data) => {
  const existing = await prisma.taxConfiguration.findFirst({
    where: { id: taxConfigId, organizationId },
  });

  if (!existing) {
    const err = new Error('Tax configuration not found');
    err.statusCode = 404;
    throw err;
  }

  const updateData = { ...data };
  if (data.effectiveFrom) updateData.effectiveFrom = new Date(data.effectiveFrom);
  if (data.effectiveTo) updateData.effectiveTo = new Date(data.effectiveTo);

  return prisma.taxConfiguration.update({
    where: { id: taxConfigId },
    data: updateData,
  });
};

module.exports = {
  listTaxConfigs,
  createTaxConfig,
  updateTaxConfig,
};

