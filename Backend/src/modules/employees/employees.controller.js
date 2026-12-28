const service = require('./employees.service');
const {
  createEmployeeSchema,
  updateEmployeeSchema,
  updateEmployeeStatusSchema,
  assignCompanySchema,
  assignRolesSchema,
} = require('./employees.validator');
const { success, created, paginated } = require('../../utils/response');
const { getPagination, buildPaginationMeta } = require('../../utils/pagination');

const createEmployee = async (req, res, next) => {
  try {
    const data = createEmployeeSchema.parse(req.body);
    const result = await service.createEmployee(req.organization.id, data);
    return created(res, 'Employee created successfully', result);
  } catch (err) {
    next(err);
  }
};

const listEmployees = async (req, res, next) => {
  try {
    const { page, limit, skip, take } = getPagination(req.query);
    const { total, data } = await service.listEmployees(req.organization.id, {
      skip,
      take,
      companyId: req.query.companyId,
      search: req.query.search,
      status: req.query.status,
    });
    return paginated(res, data, buildPaginationMeta(page, limit, total));
  } catch (err) {
    next(err);
  }
};

const getEmployee = async (req, res, next) => {
  try {
    const employee = await service.getEmployeeDetails(
      req.organization.id,
      req.params.id
    );
    return success(res, 'Employee details retrieved', employee);
  } catch (err) {
    next(err);
  }
};

const updateEmployee = async (req, res, next) => {
  try {
    const data = updateEmployeeSchema.parse(req.body);
    const updated = await service.updateEmployee(
      req.organization.id,
      req.params.id,
      data
    );
    return success(res, 'Employee updated successfully', updated);
  } catch (err) {
    next(err);
  }
};

const updateEmployeeStatus = async (req, res, next) => {
  try {
    const { status } = updateEmployeeStatusSchema.parse(req.body);
    const updated = await service.updateEmployeeStatus(
      req.organization.id,
      req.params.id,
      status
    );
    return success(res, 'Employee status updated', updated);
  } catch (err) {
    next(err);
  }
};

const assignCompany = async (req, res, next) => {
  try {
    const data = assignCompanySchema.parse(req.body);
    const result = await service.assignCompanyToEmployee(
      req.organization.id,
      req.params.id,
      data
    );
    return success(res, 'Company assigned to employee', result);
  } catch (err) {
    next(err);
  }
};

const removeCompany = async (req, res, next) => {
  try {
    await service.removeCompanyFromEmployee(
      req.organization.id,
      req.params.id,
      req.params.companyId
    );
    return success(res, 'Company assignment removed');
  } catch (err) {
    next(err);
  }
};

const assignRoles = async (req, res, next) => {
  try {
    const { companyId, roleIds } = assignRolesSchema.parse(req.body);
    const result = await service.assignRolesToEmployee(
      req.organization.id,
      req.params.id,
      companyId,
      roleIds
    );
    return success(res, 'Roles assigned successfully', result);
  } catch (err) {
    next(err);
  }
};

module.exports = {
  createEmployee,
  listEmployees,
  getEmployee,
  updateEmployee,
  updateEmployeeStatus,
  assignCompany,
  removeCompany,
  assignRoles,
};

