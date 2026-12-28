const service = require('./reports.service');
const { success } = require('../../utils/response');

const getOverview = async (req, res, next) => {
  try {
    const stats = await service.getOverviewStats(
      req.organization.id,
      req.query.companyId
    );
    return success(res, 'Overview statistics retrieved', stats);
  } catch (err) {
    next(err);
  }
};

const getProjects = async (req, res, next) => {
  try {
    const stats = await service.getProjectStats(
      req.organization.id,
      req.query.companyId
    );
    return success(res, 'Project statistics retrieved', stats);
  } catch (err) {
    next(err);
  }
};

const getFinance = async (req, res, next) => {
  try {
    const summary = await service.getFinanceSummary(
      req.organization.id,
      req.query.companyId
    );
    return success(res, 'Finance summary retrieved', summary);
  } catch (err) {
    next(err);
  }
};

const getEmployees = async (req, res, next) => {
  try {
    const workload = await service.getEmployeeWorkload(
      req.organization.id,
      req.query.companyId
    );
    return success(res, 'Employee workload retrieved', workload);
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getOverview,
  getProjects,
  getFinance,
  getEmployees,
};

