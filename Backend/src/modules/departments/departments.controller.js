const service = require('./departments.service');
const {
  createDepartmentSchema,
  updateDepartmentSchema,
} = require('./departments.validator');
const { success, created } = require('../../utils/response');

const listDepartments = async (req, res, next) => {
  try {
    const departments = await service.listDepartments(
      req.organization.id,
      req.query.companyId
    );
    return success(res, 'Departments retrieved', departments);
  } catch (err) {
    next(err);
  }
};

const createDepartment = async (req, res, next) => {
  try {
    const data = createDepartmentSchema.parse(req.body);
    const department = await service.createDepartment(req.organization.id, data);
    return created(res, 'Department created successfully', department);
  } catch (err) {
    next(err);
  }
};

const updateDepartment = async (req, res, next) => {
  try {
    const data = updateDepartmentSchema.parse(req.body);
    const updated = await service.updateDepartment(
      req.organization.id,
      req.params.id,
      data
    );
    return success(res, 'Department updated successfully', updated);
  } catch (err) {
    next(err);
  }
};

module.exports = {
  listDepartments,
  createDepartment,
  updateDepartment,
};

