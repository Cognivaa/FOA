const service = require('./tax-configurations.service');
const {
  createTaxConfigSchema,
  updateTaxConfigSchema,
} = require('./tax-configurations.validator');
const { success, created } = require('../../utils/response');

const listTaxConfigs = async (req, res, next) => {
  try {
    const list = await service.listTaxConfigs(
      req.organization.id,
      req.query.companyId
    );
    return success(res, 'Tax configurations retrieved', list);
  } catch (err) {
    next(err);
  }
};

const createTaxConfig = async (req, res, next) => {
  try {
    const data = createTaxConfigSchema.parse(req.body);
    const result = await service.createTaxConfig(req.organization.id, data);
    return created(res, 'Tax configuration created successfully', result);
  } catch (err) {
    next(err);
  }
};

const updateTaxConfig = async (req, res, next) => {
  try {
    const data = updateTaxConfigSchema.parse(req.body);
    const updated = await service.updateTaxConfig(
      req.organization.id,
      req.params.id,
      data
    );
    return success(res, 'Tax configuration updated', updated);
  } catch (err) {
    next(err);
  }
};

module.exports = {
  listTaxConfigs,
  createTaxConfig,
  updateTaxConfig,
};

