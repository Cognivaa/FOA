const bcrypt = require('bcryptjs');
const prisma = require('../../config/prisma');

const createEmployee = async (organizationId, data) => {
  // 1. Fetch organization settings to check multiCompanyAssignmentEnabled
  const settings = await prisma.organizationSettings.findUnique({
    where: { organizationId },
  });

  const multiCompanyEnabled = settings ? settings.multiCompanyAssignmentEnabled : true;

  if (!multiCompanyEnabled && data.companyIds.length > 1) {
    const err = new Error(
      'Multi-company assignment is disabled for this organization'
    );
    err.statusCode = 400;
    err.errorCode = 'MULTI_COMPANY_DISABLED';
    throw err;
  }

  // 2. Validate all companyIds belong to this organization
  const validCompanies = await prisma.company.findMany({
    where: {
      organizationId,
      id: { in: data.companyIds },
      status: 'ACTIVE',
    },
  });

  if (validCompanies.length !== data.companyIds.length) {
    const err = new Error('One or more selected companies are invalid or inactive');
    err.statusCode = 400;
    throw err;
  }

  // 3. Check subscription employee limit if defined
  const sub = await prisma.subscription.findUnique({
    where: { organizationId },
    include: { plan: true },
  });

  if (sub?.plan?.maxEmployees) {
    const currentEmployees = await prisma.membership.count({
      where: { organizationId, status: 'ACTIVE' },
    });
    if (currentEmployees >= sub.plan.maxEmployees) {
      const err = new Error(
        `Your subscription limit of ${sub.plan.maxEmployees} employees has been reached`
      );
      err.statusCode = 403;
      err.errorCode = 'EMPLOYEE_LIMIT_REACHED';
      throw err;
    }
  }

  // 4. Hash password or default temporary password
  const rawPassword = data.password || 'Welcome@123';
  const passwordHash = await bcrypt.hash(rawPassword, 12);

  return prisma.$transaction(async (tx) => {
    // Check if user already exists
    const normalizedEmail = data.email.trim().toLowerCase();
    let user = await tx.user.findFirst({
      where: { email: { equals: normalizedEmail, mode: 'insensitive' } },
    });

    let accountCreated = false;
    if (!user) {
      user = await tx.user.create({
        data: {
          name: data.name,
          email: normalizedEmail,
          phone: data.phone,
          passwordHash,
          mustChangePassword: !data.password,
        },
      });
      accountCreated = true;
    }

    // Check if already a member of this organization
    const existingMembership = await tx.membership.findUnique({
      where: {
        organizationId_userId: {
          organizationId,
          userId: user.id,
        },
      },
    });

    if (existingMembership) {
      const err = new Error('User is already a member of this organization');
      err.statusCode = 409;
      throw err;
    }

    // Create Membership
    const membership = await tx.membership.create({
      data: {
        organizationId,
        userId: user.id,
        employeeCode: data.employeeCode,
        designation: data.designation,
      },
    });

    // Create Company Assignments
    const roleMap = {};
    if (data.roleAssignments) {
      data.roleAssignments.forEach((ra) => {
        roleMap[ra.companyId] = ra.roleIds;
      });
    }

    for (let i = 0; i < data.companyIds.length; i++) {
      const cId = data.companyIds[i];
      const assignedRoleIds = roleMap[cId] || [];

      await tx.userCompanyAssignment.create({
        data: {
          organizationId,
          companyId: cId,
          userId: user.id,
          roleIds: assignedRoleIds,
          departmentId: data.departmentId || null,
          isDefaultCompany: i === 0,
        },
      });
    }

    return {
      userId: user.id,
      name: user.name,
      email: user.email,
      employeeCode: membership.employeeCode,
      designation: membership.designation,
      assignedCompaniesCount: data.companyIds.length,
      defaultLoginPassword: accountCreated && !data.password ? rawPassword : null,
      mustChangePassword: accountCreated && !data.password,
    };
  });
};

const listEmployees = async (organizationId, { skip, take, companyId, search, status }) => {
  const where = { organizationId };
  if (status) where.status = status;

  if (search) {
    where.user = {
      OR: [
        { name: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } },
      ],
    };
  }

  // If filtered by company, find userIds with that company assignment
  if (companyId) {
    const userAssignments = await prisma.userCompanyAssignment.findMany({
      where: { organizationId, companyId, status: 'ACTIVE' },
      select: { userId: true },
    });
    const userIds = userAssignments.map((a) => a.userId);
    where.userId = { in: userIds };
  }

  const [total, data] = await Promise.all([
    prisma.membership.count({ where }),
    prisma.membership.findMany({
      where,
      skip,
      take,
      orderBy: { createdAt: 'desc' },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            phone: true,
            status: true,
            userCompanyAssignments: {
              where: { organizationId, status: 'ACTIVE' },
              include: {
                company: { select: { id: true, companyName: true, companyCode: true } },
              },
            },
          },
        },
      },
    }),
  ]);

  return { total, data };
};

const getEmployeeDetails = async (organizationId, employeeUserId) => {
  const membership = await prisma.membership.findUnique({
    where: {
      organizationId_userId: {
        organizationId,
        userId: employeeUserId,
      },
    },
    include: {
      user: {
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
          status: true,
          userCompanyAssignments: {
            where: { organizationId },
            include: {
              company: { select: { id: true, companyName: true, companyCode: true } },
            },
          },
        },
      },
    },
  });

  if (!membership) {
    const err = new Error('Employee not found');
    err.statusCode = 404;
    throw err;
  }

  return membership;
};

const updateEmployee = async (organizationId, employeeUserId, data) => {
  return prisma.$transaction(async (tx) => {
    // Update user info
    if (data.name || data.phone) {
      await tx.user.update({
        where: { id: employeeUserId },
        data: {
          name: data.name,
          phone: data.phone,
        },
      });
    }

    // Update membership info
    const updatedMembership = await tx.membership.update({
      where: {
        organizationId_userId: {
          organizationId,
          userId: employeeUserId,
        },
      },
      data: {
        designation: data.designation,
        employeeCode: data.employeeCode,
      },
    });

    if (data.departmentId !== undefined) {
      await tx.userCompanyAssignment.updateMany({
        where: { organizationId, userId: employeeUserId },
        data: { departmentId: data.departmentId },
      });
    }

    return updatedMembership;
  });
};

const updateEmployeeStatus = async (organizationId, employeeUserId, status) => {
  return prisma.membership.update({
    where: {
      organizationId_userId: {
        organizationId,
        userId: employeeUserId,
      },
    },
    data: { status },
  });
};

const assignCompanyToEmployee = async (organizationId, employeeUserId, data) => {
  // Check multi-company setting
  const settings = await prisma.organizationSettings.findUnique({
    where: { organizationId },
  });

  const multiCompanyEnabled = settings ? settings.multiCompanyAssignmentEnabled : true;

  if (!multiCompanyEnabled) {
    const existingCount = await prisma.userCompanyAssignment.count({
      where: { organizationId, userId: employeeUserId, status: 'ACTIVE' },
    });
    if (existingCount >= 1) {
      const err = new Error(
        'Multi-company assignment is disabled for this organization'
      );
      err.statusCode = 400;
      throw err;
    }
  }

  return prisma.userCompanyAssignment.upsert({
    where: {
      organizationId_companyId_userId: {
        organizationId,
        companyId: data.companyId,
        userId: employeeUserId,
      },
    },
    update: {
      status: 'ACTIVE',
      roleIds: data.roleIds,
      departmentId: data.departmentId,
      isDefaultCompany: data.isDefaultCompany,
    },
    create: {
      organizationId,
      companyId: data.companyId,
      userId: employeeUserId,
      roleIds: data.roleIds,
      departmentId: data.departmentId,
      isDefaultCompany: data.isDefaultCompany,
    },
  });
};

const removeCompanyFromEmployee = async (organizationId, employeeUserId, companyId) => {
  return prisma.userCompanyAssignment.update({
    where: {
      organizationId_companyId_userId: {
        organizationId,
        companyId,
        userId: employeeUserId,
      },
    },
    data: { status: 'REMOVED' },
  });
};

const assignRolesToEmployee = async (organizationId, employeeUserId, companyId, roleIds) => {
  const assignment = await prisma.userCompanyAssignment.findUnique({
    where: {
      organizationId_companyId_userId: {
        organizationId,
        companyId,
        userId: employeeUserId,
      },
    },
  });

  if (!assignment) {
    const err = new Error('Employee is not assigned to this company');
    err.statusCode = 404;
    throw err;
  }

  return prisma.userCompanyAssignment.update({
    where: { id: assignment.id },
    data: { roleIds },
  });
};

module.exports = {
  createEmployee,
  listEmployees,
  getEmployeeDetails,
  updateEmployee,
  updateEmployeeStatus,
  assignCompanyToEmployee,
  removeCompanyFromEmployee,
  assignRolesToEmployee,
};

