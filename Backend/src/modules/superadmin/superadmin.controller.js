const service = require('./superadmin.service');
const {
  createPlanSchema,
  updatePlanSchema,
  updateOrgStatusSchema,
  assignSubscriptionSchema,
} = require('./superadmin.validator');
const { success, created, paginated } = require('../../utils/response');
const { getPagination, buildPaginationMeta } = require('../../utils/pagination');

const getDashboard = async (req, res, next) => {
  try {
    const stats = await service.getDashboardStats();
    return success(res, 'Dashboard statistics retrieved', stats);
  } catch (err) {
    next(err);
  }
};

const getOrganizations = async (req, res, next) => {
  try {
    const { page, limit, skip, take } = getPagination(req.query);
    const { total, data } = await service.listOrganizations({
      skip,
      take,
      search: req.query.search,
      status: req.query.status,
    });
    return paginated(res, data, buildPaginationMeta(page, limit, total));
  } catch (err) {
    next(err);
  }
};

const getOrganization = async (req, res, next) => {
  try {
    const org = await service.getOrganizationDetails(req.params.id);
    return success(res, 'Organization details retrieved', org);
  } catch (err) {
    next(err);
  }
};

const updateOrganizationStatus = async (req, res, next) => {
  try {
    const { status } = updateOrgStatusSchema.parse(req.body);
    const updated = await service.updateOrganizationStatus(req.params.id, status);
    return success(res, 'Organization status updated', updated);
  } catch (err) {
    next(err);
  }
};

const getPlans = async (req, res, next) => {
  try {
    const plans = await service.listPlans();
    return success(res, 'Subscription plans retrieved', plans);
  } catch (err) {
    next(err);
  }
};

const createPlan = async (req, res, next) => {
  try {
    const data = createPlanSchema.parse(req.body);
    const plan = await service.createPlan(data);
    return created(res, 'Subscription plan created', plan);
  } catch (err) {
    next(err);
  }
};

const updatePlan = async (req, res, next) => {
  try {
    const data = updatePlanSchema.parse(req.body);
    const updated = await service.updatePlan(req.params.id, data);
    return success(res, 'Subscription plan updated', updated);
  } catch (err) {
    next(err);
  }
};

const assignSubscription = async (req, res, next) => {
  try {
    const data = assignSubscriptionSchema.parse(req.body);
    const subscription = await service.assignSubscription(req.params.id, data);
    return success(res, 'Subscription assigned successfully', subscription);
  } catch (err) {
    next(err);
  }
};

const getAuditLogs = async (req, res, next) => {
  try {
    const { page, limit, skip, take } = getPagination(req.query);
    const { total, data } = await service.listPlatformAuditLogs({ skip, take });
    return paginated(res, data, buildPaginationMeta(page, limit, total));
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getDashboard,
  getOrganizations,
  getOrganization,
  updateOrganizationStatus,
  getPlans,
  createPlan,
  updatePlan,
  assignSubscription,
  getAuditLogs,
};

