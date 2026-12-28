const service = require('./organizations.service');
const { updateOrganizationSchema } = require('./organizations.validator');
const { success } = require('../../utils/response');

const getCurrent = async (req, res, next) => {
  try {
    const org = await service.getCurrentOrganization(req.organization.id);
    return success(res, 'Organization details retrieved', org);
  } catch (err) {
    next(err);
  }
};

const updateCurrent = async (req, res, next) => {
  try {
    const data = updateOrganizationSchema.parse(req.body);
    const updated = await service.updateCurrentOrganization(req.organization.id, data);
    return success(res, 'Organization updated successfully', updated);
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getCurrent,
  updateCurrent,
};

