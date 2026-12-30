const prisma = require('../../config/prisma');
const { invalidateContextPrefix } = require('../../utils/context-cache');

const getSettings = async (organizationId) => {
  return prisma.organizationSettings.upsert({
    where: { organizationId },
    update: {},
    create: { organizationId },
  });
};

const updateSettings = async (organizationId, data) => {
  const updated = await prisma.organizationSettings.upsert({
    where: { organizationId },
    update: data,
    create: {
      organizationId,
      ...data,
    },
  });
  invalidateContextPrefix(`tenant:${organizationId}:`);
  return updated;
};

module.exports = {
  getSettings,
  updateSettings,
};

