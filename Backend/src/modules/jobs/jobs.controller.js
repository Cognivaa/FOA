const service = require('./jobs.service');
const {
  createJobSchema,
  updateJobSchema,
  updateJobStatusSchema,
  assignJobEmployeesSchema,
} = require('./jobs.validator');
const { success, created, paginated } = require('../../utils/response');
const { getPagination, buildPaginationMeta } = require('../../utils/pagination');

const createJob = async (req, res, next) => {
  try {
    const data = createJobSchema.parse(req.body);
    const result = await service.createJob(req.organization.id, data);
    return created(res, 'Job created successfully', result);
  } catch (err) {
    next(err);
  }
};

const listJobs = async (req, res, next) => {
  try {
    const { page, limit, skip, take } = getPagination(req.query);
    const { total, data } = await service.listJobs(req.organization.id, {
      projectId: req.query.projectId,
      phaseId: req.query.phaseId,
      companyId: req.query.companyId,
      assignedToUserId: req.query.assignedToUserId,
      status: req.query.status,
      skip,
      take,
    });
    return paginated(res, data, buildPaginationMeta(page, limit, total));
  } catch (err) {
    next(err);
  }
};

const getJob = async (req, res, next) => {
  try {
    const job = await service.getJobDetails(req.organization.id, req.params.id);
    return success(res, 'Job details retrieved', job);
  } catch (err) {
    next(err);
  }
};

const updateJob = async (req, res, next) => {
  try {
    const data = updateJobSchema.parse(req.body);
    const updated = await service.updateJob(
      req.organization.id,
      req.params.id,
      data
    );
    return success(res, 'Job updated successfully', updated);
  } catch (err) {
    next(err);
  }
};

const updateStatus = async (req, res, next) => {
  try {
    const { status } = updateJobStatusSchema.parse(req.body);
    const updated = await service.updateJobStatus(
      req.organization.id,
      req.params.id,
      status
    );
    return success(res, 'Job status updated', updated);
  } catch (err) {
    next(err);
  }
};

const assignEmployees = async (req, res, next) => {
  try {
    const { userIds } = assignJobEmployeesSchema.parse(req.body);
    const updated = await service.assignEmployeesToJob(
      req.organization.id,
      req.params.id,
      userIds
    );
    return success(res, 'Employees assigned to job', updated);
  } catch (err) {
    next(err);
  }
};

const getBillingSummary = async (req, res, next) => {
  try {
    const summary = await service.getJobBillingSummary(
      req.organization.id,
      req.params.id
    );
    return success(res, 'Job billing summary retrieved', summary);
  } catch (err) {
    next(err);
  }
};

module.exports = {
  createJob,
  listJobs,
  getJob,
  updateJob,
  updateStatus,
  assignEmployees,
  getBillingSummary,
};


