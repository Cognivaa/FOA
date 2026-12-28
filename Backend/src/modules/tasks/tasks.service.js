const prisma = require('../../config/prisma');
const {
  computeFinalProgress,
  recalculateTaskHierarchy,
} = require('../../services/progress.service');

const createTask = async (organizationId, userId, data) => {
  let companyId = data.companyId;

  if (data.workType === 'PROJECT') {
    if (!data.projectId) {
      const err = new Error('projectId is required for project tasks');
      err.statusCode = 400;
      throw err;
    }

    const project = await prisma.project.findFirst({
      where: { id: data.projectId, organizationId },
    });

    if (!project) {
      const err = new Error('Project not found');
      err.statusCode = 404;
      throw err;
    }
    companyId = project.companyId;
  } else {
    // INTERNAL
    if (!companyId) {
      const err = new Error('companyId is required for internal tasks');
      err.statusCode = 400;
      throw err;
    }
  }

  // If subtask, verify parent task exists and inherit context if not specified
  let parent = null;
  if (data.parentTaskId) {
    parent = await prisma.task.findFirst({
      where: { id: data.parentTaskId, organizationId },
    });
    if (!parent) {
      const err = new Error('Parent task not found');
      err.statusCode = 404;
      throw err;
    }
    if (!data.workType) data.workType = parent.workType;
    if (!data.projectId && parent.projectId) data.projectId = parent.projectId;
    if (!data.jobId && parent.jobId) data.jobId = parent.jobId;
    if (!data.phaseId && parent.phaseId) data.phaseId = parent.phaseId;
    if (!companyId) companyId = parent.companyId;
  }

  const assignedTo = Array.isArray(data.assignedTo) ? data.assignedTo : [];

  return prisma.$transaction(async (tx) => {
    const task = await tx.task.create({
      data: {
        organizationId,
        companyId,
        workType: data.workType,
        projectId: data.workType === 'PROJECT' ? data.projectId : null,
        phaseId: data.workType === 'PROJECT' ? data.phaseId || null : null,
        jobId: data.workType === 'PROJECT' ? data.jobId || null : null,
        departmentId: data.workType === 'INTERNAL' ? data.departmentId || null : null,
        workCategoryId:
          data.workType === 'INTERNAL' ? data.workCategoryId || null : null,
        parentTaskId: data.parentTaskId || null,
        taskLevel: data.parentTaskId ? 'SUBTASK' : (data.taskLevel || 'TASK'),
        title: data.title,
        description: data.description,
        assignedTo,
        startDate: data.startDate ? new Date(data.startDate) : null,
        dueDate: data.dueDate ? new Date(data.dueDate) : null,
        priority: data.priority || 'MEDIUM',
        progressMode: data.progressMode || 'HYBRID',
        estimatedHours: data.estimatedHours || 0,
        createdBy: userId,
        status: 'OPEN',
      },
    });

    // Create work assignments for assigned users
    if (assignedTo.length > 0) {
      await tx.workAssignment.createMany({
        data: assignedTo.map((uId) => ({
          organizationId,
          companyId,
          workType: data.workType,
          projectId: task.projectId,
          taskId: task.id,
          assignedUserId: uId,
          assignedBy: userId,
          status: 'ACTIVE',
        })),
        skipDuplicates: true,
      });
    }

    const assignedUsers = assignedTo.length > 0
      ? await tx.user.findMany({
          where: { id: { in: assignedTo } },
          select: { id: true, name: true, email: true },
        })
      : [];

    return { ...task, assignedUsers };
  });
};

const listTasks = async (organizationId, { workType, projectId, jobId, departmentId, companyId, assignedToUserId, status, skip, take }) => {
  const where = { organizationId };
  if (workType) where.workType = workType;
  if (projectId) where.projectId = projectId;
  if (jobId) where.jobId = jobId;
  if (departmentId) where.departmentId = departmentId;
  if (companyId) where.companyId = companyId;
  if (status) where.status = status;
  if (assignedToUserId) {
    where.assignedTo = { has: assignedToUserId };
  }

  const [total, data] = await Promise.all([
    prisma.task.count({ where }),
    prisma.task.findMany({
      where,
      skip,
      take,
      orderBy: { createdAt: 'desc' },
      include: {
        project: { select: { id: true, projectName: true, projectNumber: true } },
        job: { select: { id: true, jobName: true, jobNumber: true } },
        department: { select: { id: true, departmentName: true } },
        _count: { select: { subtasks: true, workUpdates: true } },
      },
    }),
  ]);

  const allUserIds = Array.from(new Set(data.flatMap((t) => t.assignedTo || [])));
  const userMap = {};
  if (allUserIds.length > 0) {
    const users = await prisma.user.findMany({
      where: { id: { in: allUserIds } },
      select: { id: true, name: true, email: true },
    });
    users.forEach((u) => {
      userMap[u.id] = u;
    });
  }

  const enrichedData = data.map((t) => ({
    ...t,
    assignedUsers: (t.assignedTo || []).map((id) => userMap[id]).filter(Boolean),
  }));

  return { total, data: enrichedData };
};

const getTaskDetails = async (organizationId, taskId) => {
  const task = await prisma.task.findFirst({
    where: { id: taskId, organizationId },
    include: {
      subtasks: { orderBy: { createdAt: 'asc' } },
      workUpdates: { orderBy: { createdAt: 'desc' }, include: { user: { select: { id: true, name: true, email: true } } } },
      workAssignments: { include: { assignedUser: { select: { id: true, name: true, email: true } } } },
      creator: { select: { id: true, name: true, email: true } },
      project: { select: { id: true, projectName: true, projectNumber: true } },
      job: { select: { id: true, jobName: true, jobNumber: true } },
      department: { select: { id: true, departmentName: true } },
    },
  });

  if (!task) {
    const err = new Error('Task not found');
    err.statusCode = 404;
    throw err;
  }

  return task;
};

const updateTask = async (organizationId, taskId, data) => {
  const task = await prisma.task.findFirst({
    where: { id: taskId, organizationId },
  });

  if (!task) {
    const err = new Error('Task not found');
    err.statusCode = 404;
    throw err;
  }

  const updateData = { ...data };
  if (data.startDate) updateData.startDate = new Date(data.startDate);
  if (data.dueDate) updateData.dueDate = new Date(data.dueDate);

  return prisma.task.update({
    where: { id: taskId },
    data: updateData,
  });
};

const updateTaskProgress = async (organizationId, userId, taskId, { progress, comment, attachments }) => {
  const task = await prisma.task.findFirst({
    where: { id: taskId, organizationId },
  });

  if (!task) {
    const err = new Error('Task not found');
    err.statusCode = 404;
    throw err;
  }

  const prevProgress = Number(task.finalProgress || 0);
  const newManualProgress = Number(progress);
  const finalProg = computeFinalProgress(
    task.progressMode,
    newManualProgress,
    Number(task.calculatedProgress || 0)
  );

  await prisma.$transaction(async (tx) => {
    // 1. Update task progress
    await tx.task.update({
      where: { id: taskId },
      data: {
        manualProgress: newManualProgress,
        finalProgress: finalProg,
        status: finalProg === 100 ? 'COMPLETED' : 'IN_PROGRESS',
      },
    });

    // 2. Create work update history entry
    await tx.workUpdate.create({
      data: {
        organizationId,
        companyId: task.companyId,
        taskId,
        userId,
        previousProgress: prevProgress,
        newProgress: finalProg,
        comment: comment || `Progress updated to ${finalProg}%`,
        attachments: attachments || [],
      },
    });
  });

  // 3. Recalculate hierarchy upwards (asynchronously or synchronously)
  await recalculateTaskHierarchy(taskId, organizationId);

  return prisma.task.findUnique({
    where: { id: taskId },
    include: { workUpdates: { take: 5, orderBy: { createdAt: 'desc' } } },
  });
};

const updateTaskStatus = async (organizationId, taskId, status) => {
  const task = await prisma.task.findFirst({
    where: { id: taskId, organizationId },
  });

  if (!task) {
    const err = new Error('Task not found');
    err.statusCode = 404;
    throw err;
  }

  return prisma.task.update({
    where: { id: taskId },
    data: { status },
  });
};

const assignEmployeesToTask = async (organizationId, assignedByUserId, taskId, userIds) => {
  const task = await prisma.task.findFirst({
    where: { id: taskId, organizationId },
  });

  if (!task) {
    const err = new Error('Task not found');
    err.statusCode = 404;
    throw err;
  }

  const cleanUserIds = Array.from(new Set(userIds || []));

  return prisma.$transaction(async (tx) => {
    const updated = await tx.task.update({
      where: { id: taskId },
      data: { assignedTo: cleanUserIds },
    });

    // Deactivate assignments no longer assigned
    await tx.workAssignment.updateMany({
      where: {
        taskId,
        assignedUserId: { notIn: cleanUserIds },
        status: 'ACTIVE',
      },
      data: { status: 'INACTIVE' },
    });

    // Create or reactivate active assignments
    for (const uId of cleanUserIds) {
      const existing = await tx.workAssignment.findFirst({
        where: { taskId, assignedUserId: uId },
      });
      if (existing) {
        if (existing.status !== 'ACTIVE') {
          await tx.workAssignment.update({
            where: { id: existing.id },
            data: { status: 'ACTIVE', assignedBy: assignedByUserId },
          });
        }
      } else {
        await tx.workAssignment.create({
          data: {
            organizationId,
            companyId: task.companyId,
            workType: task.workType,
            projectId: task.projectId,
            taskId,
            assignedUserId: uId,
            assignedBy: assignedByUserId,
            status: 'ACTIVE',
          },
        });
      }
    }

    const assignedUsers = cleanUserIds.length > 0
      ? await tx.user.findMany({
          where: { id: { in: cleanUserIds } },
          select: { id: true, name: true, email: true },
        })
      : [];

    return { ...updated, assignedUsers };
  });
};

const addCommentToTask = async (organizationId, userId, taskId, comment, attachments) => {
  const task = await prisma.task.findFirst({
    where: { id: taskId, organizationId },
  });

  if (!task) {
    const err = new Error('Task not found');
    err.statusCode = 404;
    throw err;
  }

  return prisma.workUpdate.create({
    data: {
      organizationId,
      companyId: task.companyId,
      taskId,
      userId,
      previousProgress: task.finalProgress,
      newProgress: task.finalProgress,
      comment,
      attachments: attachments || [],
    },
    include: { user: { select: { id: true, name: true, email: true } } },
  });
};

module.exports = {
  createTask,
  listTasks,
  getTaskDetails,
  updateTask,
  updateTaskProgress,
  updateTaskStatus,
  assignEmployeesToTask,
  addCommentToTask,
};

