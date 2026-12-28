const service = require('./work-categories.service');
const {
  createWorkCategorySchema,
  updateWorkCategorySchema,
} = require('./work-categories.validator');
const { success, created } = require('../../utils/response');

const listCategories = async (req, res, next) => {
  try {
    const categories = await service.listWorkCategories(
      req.organization.id,
      req.query.departmentId
    );
    return success(res, 'Work categories retrieved', categories);
  } catch (err) {
    next(err);
  }
};

const createCategory = async (req, res, next) => {
  try {
    const data = createWorkCategorySchema.parse(req.body);
    const category = await service.createWorkCategory(req.organization.id, data);
    return created(res, 'Work category created successfully', category);
  } catch (err) {
    next(err);
  }
};

const updateCategory = async (req, res, next) => {
  try {
    const data = updateWorkCategorySchema.parse(req.body);
    const updated = await service.updateWorkCategory(
      req.organization.id,
      req.params.id,
      data
    );
    return success(res, 'Work category updated successfully', updated);
  } catch (err) {
    next(err);
  }
};

module.exports = {
  listCategories,
  createCategory,
  updateCategory,
};

