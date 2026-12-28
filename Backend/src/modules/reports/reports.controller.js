const service = require('./reports.service');
const { success, paginated } = require('../../utils/response');
const { getPagination, buildPaginationMeta } = require('../../utils/pagination');

const getBilling = async (req, res, next) => {
  try {
    const { page, limit, skip, take } = getPagination(req.query);
    const { total, data } = await service.getBillingReport(req.organization.id, {
      companyId: req.query.companyId,
      fromDate: req.query.fromDate,
      toDate: req.query.toDate,
      status: req.query.status,
      skip,
      take,
    });
    return paginated(res, data, buildPaginationMeta(page, limit, total));
  } catch (err) {
    next(err);
  }
};

const getPayments = async (req, res, next) => {
  try {
    const { page, limit, skip, take } = getPagination(req.query);
    const { total, data } = await service.getPaymentsReport(req.organization.id, {
      companyId: req.query.companyId,
      fromDate: req.query.fromDate,
      toDate: req.query.toDate,
      skip,
      take,
    });
    return paginated(res, data, buildPaginationMeta(page, limit, total));
  } catch (err) {
    next(err);
  }
};

const getTax = async (req, res, next) => {
  try {
    const summary = await service.getTaxReport(req.organization.id, {
      companyId: req.query.companyId,
      fromDate: req.query.fromDate,
      toDate: req.query.toDate,
    });
    return success(res, 'Tax report retrieved', summary);
  } catch (err) {
    next(err);
  }
};

const getProjectProgress = async (req, res, next) => {
  try {
    const { page, limit, skip, take } = getPagination(req.query);
    const { total, data } = await service.getProjectProgressReport(
      req.organization.id,
      {
        companyId: req.query.companyId,
        skip,
        take,
      }
    );
    return paginated(res, data, buildPaginationMeta(page, limit, total));
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getBilling,
  getPayments,
  getTax,
  getProjectProgress,
};

