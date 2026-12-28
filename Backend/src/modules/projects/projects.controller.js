const service = require('./projects.service');
const {
  createProjectSchema,
  updateProjectSchema,
  updateProjectStatusSchema,
  createPhaseSchema,
  updatePhaseSchema,
} = require('./projects.validator');
const { success, created, paginated } = require('../../utils/response');
const { getPagination, buildPaginationMeta } = require('../../utils/pagination');

const createProject = async (req, res, next) => {
  try {
    const data = createProjectSchema.parse(req.body);
    const result = await service.createManualProject(
      req.organization.id,
      req.user.id,
      data
    );
    return created(res, 'Project created successfully', result);
  } catch (err) {
    next(err);
  }
};

const listProjects = async (req, res, next) => {
  try {
    const { page, limit, skip, take } = getPagination(req.query);
    const { total, data } = await service.listProjects(req.organization.id, {
      companyId: req.query.companyId,
      status: req.query.status,
      search: req.query.search,
      skip,
      take,
    });
    return paginated(res, data, buildPaginationMeta(page, limit, total));
  } catch (err) {
    next(err);
  }
};

const getProject = async (req, res, next) => {
  try {
    const project = await service.getProjectDetails(
      req.organization.id,
      req.params.id
    );
    return success(res, 'Project details retrieved', project);
  } catch (err) {
    next(err);
  }
};

const updateProject = async (req, res, next) => {
  try {
    const data = updateProjectSchema.parse(req.body);
    const updated = await service.updateProject(
      req.organization.id,
      req.params.id,
      data
    );
    return success(res, 'Project updated successfully', updated);
  } catch (err) {
    next(err);
  }
};

const updateStatus = async (req, res, next) => {
  try {
    const { status } = updateProjectStatusSchema.parse(req.body);
    const updated = await service.updateProjectStatus(
      req.organization.id,
      req.params.id,
      status
    );
    return success(res, 'Project status updated', updated);
  } catch (err) {
    next(err);
  }
};

const createPhase = async (req, res, next) => {
  try {
    const data = createPhaseSchema.parse(req.body);
    const phase = await service.createPhase(
      req.organization.id,
      req.params.id,
      data
    );
    return created(res, 'Phase created successfully', phase);
  } catch (err) {
    next(err);
  }
};

const listPhases = async (req, res, next) => {
  try {
    const phases = await service.listPhases(req.organization.id, req.params.id);
    return success(res, 'Project phases retrieved', phases);
  } catch (err) {
    next(err);
  }
};

const updatePhase = async (req, res, next) => {
  try {
    const data = updatePhaseSchema.parse(req.body);
    const updated = await service.updatePhase(
      req.organization.id,
      req.params.phaseId,
      data
    );
    return success(res, 'Phase updated successfully', updated);
  } catch (err) {
    next(err);
  }
};

module.exports = {
  createProject,
  listProjects,
  getProject,
  updateProject,
  updateStatus,
  createPhase,
  listPhases,
  updatePhase,
};

