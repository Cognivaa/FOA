const prisma = require('../../config/prisma');

const listWorkCategories = async (organizationId, departmentId) => {
  const where = { organizationId };
  if (departmentId) where.departmentId = departmentId;

  return prisma.workCategory.findMany({
    where,
    orderBy: { createdAt: 'desc' },
    include: {
      department: { select: { id: true, departmentName: true, departmentCode: true } },
      _count: { select: { tasks: true } },
    },
  });
};

const createWorkCategory = async (organizationId, data) => {
  const dept = await prisma.department.findFirst({
    where: { id: data.departmentId, organizationId },
  });

  if (!dept) {
    const err = new Error('Department not found');
    err.statusCode = 404;
    throw err;
  }

  return prisma.workCategory.create({
    data: {
      organizationId,
      companyId: dept.companyId,
      departmentId: data.departmentId,
      name: data.name,
      description: data.description,
    },
  });
};

const updateWorkCategory = async (organizationId, categoryId, data) => {
  const cat = await prisma.workCategory.findFirst({
    where: { id: categoryId, organizationId },
  });

  if (!cat) {
    const err = new Error('Work category not found');
    err.statusCode = 404;
    throw err;
  }

  return prisma.workCategory.update({
    where: { id: categoryId },
    data,
  });
};

module.exports = {
  listWorkCategories,
  createWorkCategory,
  updateWorkCategory,
};

