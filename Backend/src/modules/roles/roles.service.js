const prisma = require('../../config/prisma');

const listPermissions = async () => {
  return prisma.permission.findMany({
    orderBy: [{ module: 'asc' }, { action: 'asc' }],
  });
};

const listRoles = async (organizationId) => {
  return prisma.role.findMany({
    where: { organizationId },
    orderBy: { createdAt: 'asc' },
    include: {
      rolePermissions: {
        include: {
          permission: {
            select: { id: true, code: true, module: true, action: true, description: true },
          },
        },
      },
    },
  });
};

const getRoleDetails = async (organizationId, roleId) => {
  const role = await prisma.role.findFirst({
    where: { id: roleId, organizationId },
    include: {
      rolePermissions: {
        include: {
          permission: true,
        },
      },
    },
  });

  if (!role) {
    const err = new Error('Role not found');
    err.statusCode = 404;
    throw err;
  }

  return role;
};

const createRole = async (organizationId, data) => {
  const { permissionIds, ...roleData } = data;

  return prisma.$transaction(async (tx) => {
    const role = await tx.role.create({
      data: {
        ...roleData,
        organizationId,
        isSystemRole: false,
      },
    });

    if (permissionIds && permissionIds.length > 0) {
      await tx.rolePermission.createMany({
        data: permissionIds.map((pId) => ({
          organizationId,
          roleId: role.id,
          permissionId: pId,
        })),
        skipDuplicates: true,
      });
    }

    return role;
  });
};

const updateRole = async (organizationId, roleId, data) => {
  const role = await prisma.role.findFirst({
    where: { id: roleId, organizationId },
  });

  if (!role) {
    const err = new Error('Role not found');
    err.statusCode = 404;
    throw err;
  }

  if (role.isSystemRole && data.name && data.name !== role.name) {
    const err = new Error('System roles cannot be renamed');
    err.statusCode = 400;
    throw err;
  }

  return prisma.role.update({
    where: { id: roleId },
    data,
  });
};

const deleteRole = async (organizationId, roleId) => {
  const role = await prisma.role.findFirst({
    where: { id: roleId, organizationId },
  });

  if (!role) {
    const err = new Error('Role not found');
    err.statusCode = 404;
    throw err;
  }

  if (role.isSystemRole) {
    const err = new Error('System roles cannot be deleted');
    err.statusCode = 400;
    throw err;
  }

  return prisma.$transaction(async (tx) => {
    await tx.rolePermission.deleteMany({
      where: { roleId, organizationId },
    });
    return tx.role.delete({ where: { id: roleId } });
  });
};

const configureRolePermissions = async (organizationId, roleId, permissionIds) => {
  const role = await prisma.role.findFirst({
    where: { id: roleId, organizationId },
  });

  if (!role) {
    const err = new Error('Role not found');
    err.statusCode = 404;
    throw err;
  }

  return prisma.$transaction(async (tx) => {
    // Remove existing permissions
    await tx.rolePermission.deleteMany({
      where: { organizationId, roleId },
    });

    // Add new permissions
    if (permissionIds.length > 0) {
      await tx.rolePermission.createMany({
        data: permissionIds.map((pId) => ({
          organizationId,
          roleId,
          permissionId: pId,
        })),
      });
    }

    return tx.role.findUnique({
      where: { id: roleId },
      include: {
        rolePermissions: { include: { permission: true } },
      },
    });
  });
};

module.exports = {
  listPermissions,
  listRoles,
  getRoleDetails,
  createRole,
  updateRole,
  deleteRole,
  configureRolePermissions,
};

