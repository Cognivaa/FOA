const service = require('./roles.service');
const {
  createRoleSchema,
  updateRoleSchema,
  configureRolePermissionsSchema,
} = require('./roles.validator');
const { success, created } = require('../../utils/response');

const listPermissions = async (req, res, next) => {
  try {
    const permissions = await service.listPermissions();
    return success(res, 'Permissions retrieved', permissions);
  } catch (err) {
    next(err);
  }
};

const listRoles = async (req, res, next) => {
  try {
    const roles = await service.listRoles(req.organization.id);
    return success(res, 'Roles retrieved', roles);
  } catch (err) {
    next(err);
  }
};

const getRole = async (req, res, next) => {
  try {
    const role = await service.getRoleDetails(req.organization.id, req.params.id);
    return success(res, 'Role details retrieved', role);
  } catch (err) {
    next(err);
  }
};

const createRole = async (req, res, next) => {
  try {
    const data = createRoleSchema.parse(req.body);
    const role = await service.createRole(req.organization.id, data);
    return created(res, 'Role created successfully', role);
  } catch (err) {
    next(err);
  }
};

const updateRole = async (req, res, next) => {
  try {
    const data = updateRoleSchema.parse(req.body);
    const updated = await service.updateRole(
      req.organization.id,
      req.params.id,
      data
    );
    return success(res, 'Role updated successfully', updated);
  } catch (err) {
    next(err);
  }
};

const deleteRole = async (req, res, next) => {
  try {
    await service.deleteRole(req.organization.id, req.params.id);
    return success(res, 'Role deleted successfully');
  } catch (err) {
    next(err);
  }
};

const configurePermissions = async (req, res, next) => {
  try {
    const { permissionIds } = configureRolePermissionsSchema.parse(req.body);
    const updated = await service.configureRolePermissions(
      req.organization.id,
      req.params.id,
      permissionIds
    );
    return success(res, 'Role permissions updated successfully', updated);
  } catch (err) {
    next(err);
  }
};

module.exports = {
  listPermissions,
  listRoles,
  getRole,
  createRole,
  updateRole,
  deleteRole,
  configurePermissions,
};

