const prisma = require('../../config/prisma');

const listDepartments = async (organizationId, companyId) => {
  const where = { organizationId };
  if (companyId) where.companyId = companyId;

  return prisma.department.findMany({
    where,
    orderBy: { createdAt: 'desc' },
    include: {
      manager: { select: { id: true, name: true, email: true } },
      company: { select: { id: true, companyName: true, companyCode: true } },
      _count: {
        select: {
          workCategories: true,
          tasks: true,
        },
      },
    },
  });
};

const createDepartment = async (organizationId, data) => {
  // Verify company belongs to organization
  const company = await prisma.company.findFirst({
    where: { id: data.companyId, organizationId },
  });

  if (!company) {
    const err = new Error('Company not found');
    err.statusCode = 404;
    throw err;
  }

  // Check unique departmentCode in this company
  const existingCode = await prisma.department.findUnique({
    where: {
      organizationId_companyId_departmentCode: {
        organizationId,
        companyId: data.companyId,
        departmentCode: data.departmentCode,
      },
    },
  });

  if (existingCode) {
    const err = new Error(
      `Department code '${data.departmentCode}' already exists in this company`
    );
    err.statusCode = 409;
    throw err;
  }

  return prisma.department.create({
    data: {
      ...data,
      organizationId,
    },
    include: {
      manager: { select: { id: true, name: true, email: true } },
    },
  });
};

const updateDepartment = async (organizationId, departmentId, data) => {
  const dept = await prisma.department.findFirst({
    where: { id: departmentId, organizationId },
  });

  if (!dept) {
    const err = new Error('Department not found');
    err.statusCode = 404;
    throw err;
  }

  return prisma.department.update({
    where: { id: departmentId },
    data,
    include: {
      manager: { select: { id: true, name: true, email: true } },
    },
  });
};

module.exports = {
  listDepartments,
  createDepartment,
  updateDepartment,
};

