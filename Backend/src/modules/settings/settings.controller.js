const service = require('./settings.service');
const { updateSettingsSchema } = require('./settings.validator');
const { success } = require('../../utils/response');

const getSettings = async (req, res, next) => {
  try {
    const settings = await service.getSettings(req.organization.id);
    return success(res, 'Organization settings retrieved', settings);
  } catch (err) {
    next(err);
  }
};

const updateSettings = async (req, res, next) => {
  try {
    const data = updateSettingsSchema.parse(req.body);
    const updated = await service.updateSettings(req.organization.id, data);
    return success(res, 'Organization settings updated', updated);
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getSettings,
  updateSettings,
};

