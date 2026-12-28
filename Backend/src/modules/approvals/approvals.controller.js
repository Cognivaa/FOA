const service = require('./approvals.service');
const { approveActionSchema, rejectActionSchema } = require('./approvals.validator');
const { success, paginated } = require('../../utils/response');
const { getPagination, buildPaginationMeta } = require('../../utils/pagination');

const listPending = async (req, res, next) => {
  try {
    const { page, limit, skip, take } = getPagination(req.query);
    const { total, data } = await service.listPendingApprovals(
      req.organization.id,
      req.query.companyId,
      { skip, take }
    );
    return paginated(res, data, buildPaginationMeta(page, limit, total));
  } catch (err) {
    next(err);
  }
};

const getApproval = async (req, res, next) => {
  try {
    const approval = await service.getApprovalDetails(
      req.organization.id,
      req.params.id
    );
    return success(res, 'Approval details retrieved', approval);
  } catch (err) {
    next(err);
  }
};

const approve = async (req, res, next) => {
  try {
    const { remarks } = approveActionSchema.parse(req.body || {});
    const result = await service.approve(
      req.organization.id,
      req.user.id,
      req.params.id,
      remarks
    );
    return success(res, 'Request approved successfully', result);
  } catch (err) {
    next(err);
  }
};

const reject = async (req, res, next) => {
  try {
    const { remarks } = rejectActionSchema.parse(req.body);
    const result = await service.reject(
      req.organization.id,
      req.user.id,
      req.params.id,
      remarks
    );
    return success(res, 'Request rejected', result);
  } catch (err) {
    next(err);
  }
};

const listHistory = async (req, res, next) => {
  try {
    const { page, limit, skip, take } = getPagination(req.query);
    const { total, data } = await service.listApprovalHistory(
      req.organization.id,
      req.query.companyId,
      { skip, take }
    );
    return paginated(res, data, buildPaginationMeta(page, limit, total));
  } catch (err) {
    next(err);
  }
};

module.exports = {
  listPending,
  getApproval,
  approve,
  reject,
  listHistory,
};

