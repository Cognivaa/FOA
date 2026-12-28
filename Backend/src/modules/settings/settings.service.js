const prisma = require('../../config/prisma');

const getSettings = async (organizationId) => {
  return prisma.organizationSettings.upsert({
    where: { organizationId },
    update: {},
    create: { organizationId },
  });
};

const updateSettings = async (organizationId, data) => {
  return prisma.organizationSettings.upsert({
    where: { organizationId },
    update: data,
    create: {
      organizationId,
      ...data,
    },
  });
};

module.exports = {
  getSettings,
  updateSettings,
};

