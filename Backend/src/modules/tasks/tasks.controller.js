const service = require('./tasks.service');
const {
  createTaskSchema,
  updateTaskSchema,
  updateTaskProgressSchema,
  updateTaskStatusSchema,
  assignEmployeesSchema,
  addCommentSchema,
} = require('./tasks.validator');
const { success, created, paginated } = require('../../utils/response');
const { getPagination, buildPaginationMeta } = require('../../utils/pagination');

const createTask = async (req, res, next) => {
  try {
    const data = createTaskSchema.parse(req.body);
    const task = await service.createTask(
      req.organization.id,
      req.user.id,
      data
    );
    return created(res, 'Task created successfully', task);
  } catch (err) {
    next(err);
  }
};

const listTasks = async (req, res, next) => {
  try {
    const { page, limit, skip, take } = getPagination(req.query);
    const { total, data } = await service.listTasks(req.organization.id, {
      workType: req.query.workType,
      projectId: req.query.projectId,
      jobId: req.query.jobId,
      departmentId: req.query.departmentId,
      companyId: req.query.companyId,
      assignedToUserId: req.query.assignedTo,
      status: req.query.status,
      skip,
      take,
    });
    return paginated(res, data, buildPaginationMeta(page, limit, total));
  } catch (err) {
    next(err);
  }
};

const getTask = async (req, res, next) => {
  try {
    const task = await service.getTaskDetails(req.organization.id, req.params.id);
    return success(res, 'Task details retrieved', task);
  } catch (err) {
    next(err);
  }
};

const updateTask = async (req, res, next) => {
  try {
    const data = updateTaskSchema.parse(req.body);
    const updated = await service.updateTask(
      req.organization.id,
      req.params.id,
      data
    );
    return success(res, 'Task updated successfully', updated);
  } catch (err) {
    next(err);
  }
};

const updateProgress = async (req, res, next) => {
  try {
    const data = updateTaskProgressSchema.parse(req.body);
    const updated = await service.updateTaskProgress(
      req.organization.id,
      req.user.id,
      req.params.id,
      data
    );
    return success(res, 'Task progress updated', updated);
  } catch (err) {
    next(err);
  }
};

const updateStatus = async (req, res, next) => {
  try {
    const { status } = updateTaskStatusSchema.parse(req.body);
    const updated = await service.updateTaskStatus(
      req.organization.id,
      req.params.id,
      status
    );
    return success(res, 'Task status updated', updated);
  } catch (err) {
    next(err);
  }
};

const assignEmployees = async (req, res, next) => {
  try {
    const { userIds } = assignEmployeesSchema.parse(req.body);
    const updated = await service.assignEmployeesToTask(
      req.organization.id,
      req.user.id,
      req.params.id,
      userIds
    );
    return success(res, 'Employees assigned to task', updated);
  } catch (err) {
    next(err);
  }
};

const addComment = async (req, res, next) => {
  try {
    const { comment, attachments } = addCommentSchema.parse(req.body);
    const update = await service.addCommentToTask(
      req.organization.id,
      req.user.id,
      req.params.id,
      comment,
      attachments
    );
    return created(res, 'Comment added', update);
  } catch (err) {
    next(err);
  }
};

module.exports = {
  createTask,
  listTasks,
  getTask,
  updateTask,
  updateProgress,
  updateStatus,
  assignEmployees,
  addComment,
};

