const service = require('./tenders.service');
const {
  createTenderSchema,
  updateTenderSchema,
  recordResultSchema,
  convertTenderToProjectSchema,
} = require('./tenders.validator');
const { success, created, paginated } = require('../../utils/response');
const { getPagination, buildPaginationMeta } = require('../../utils/pagination');

const createTender = async (req, res, next) => {
  try {
    const data = createTenderSchema.parse(req.body);
    const result = await service.createTender(
      req.organization.id,
      req.user.id,
      data
    );
    return created(res, 'Tender created successfully', result);
  } catch (err) {
    next(err);
  }
};

const listTenders = async (req, res, next) => {
  try {
    const { page, limit, skip, take } = getPagination(req.query);
    const { total, data } = await service.listTenders(req.organization.id, {
      companyId: req.query.companyId,
      status: req.query.status,
      result: req.query.result,
      search: req.query.search,
      skip,
      take,
    });
    return paginated(res, data, buildPaginationMeta(page, limit, total));
  } catch (err) {
    next(err);
  }
};

const getTender = async (req, res, next) => {
  try {
    const tender = await service.getTenderDetails(
      req.organization.id,
      req.params.id
    );
    return success(res, 'Tender details retrieved', tender);
  } catch (err) {
    next(err);
  }
};

const updateTender = async (req, res, next) => {
  try {
    const data = updateTenderSchema.parse(req.body);
    const updated = await service.updateTender(
      req.organization.id,
      req.params.id,
      data
    );
    return success(res, 'Tender updated successfully', updated);
  } catch (err) {
    next(err);
  }
};

const submitTender = async (req, res, next) => {
  try {
    const result = await service.submitTender(req.organization.id, req.params.id);
    return success(res, 'Tender marked as submitted', result);
  } catch (err) {
    next(err);
  }
};

const recordResult = async (req, res, next) => {
  try {
    const { result } = recordResultSchema.parse(req.body);
    const updated = await service.recordResult(
      req.organization.id,
      req.params.id,
      result
    );
    return success(res, `Tender result recorded as ${result}`, updated);
  } catch (err) {
    next(err);
  }
};

const convertToProject = async (req, res, next) => {
  try {
    const data = convertTenderToProjectSchema.parse(req.body);
    const project = await service.convertToProject(
      req.organization.id,
      req.params.id,
      data
    );
    return created(res, 'Won tender converted to project successfully', project);
  } catch (err) {
    next(err);
  }
};

const getSummaryReport = async (req, res, next) => {
  try {
    const summary = await service.getTenderSummaryReport(
      req.organization.id,
      req.query.companyId
    );
    return success(res, 'Tender summary report', summary);
  } catch (err) {
    next(err);
  }
};

module.exports = {
  createTender,
  listTenders,
  getTender,
  updateTender,
  submitTender,
  recordResult,
  convertToProject,
  getSummaryReport,
};

