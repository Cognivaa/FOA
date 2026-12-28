const prisma = require('../../config/prisma');
const { generateNumber } = require('../../utils/counter');
const { toPaise, serializeBigInt } = require('../../utils/money');

const createJob = async (organizationId, data) => {
  const project = await prisma.project.findFirst({
    where: { id: data.projectId, organizationId },
  });

  if (!project) {
    const err = new Error('Project not found');
    err.statusCode = 404;
    throw err;
  }

  // Auto-generate jobNumber if not supplied
  const jobNumber = data.jobNumber || (await generateNumber('job', project.companyId, 'JOB'));
  const jobName = data.jobName || data.jobTitle || 'Standard Job';

  // If phaseId is provided, verify it belongs to this project
  if (data.phaseId) {
    const phase = await prisma.projectPhase.findFirst({
      where: { id: data.phaseId, projectId: data.projectId, organizationId },
    });
    if (!phase) {
      const err = new Error('Project phase not found');
      err.statusCode = 404;
      throw err;
    }
  }

  // Check unique jobNumber within company
  const existingJob = await prisma.job.findUnique({
    where: {
      organizationId_companyId_jobNumber: {
        organizationId,
        companyId: project.companyId,
        jobNumber,
      },
    },
  });

  if (existingJob) {
    const err = new Error(`Job number '${jobNumber}' already exists in this company`);
    err.statusCode = 409;
    throw err;
  }

  const job = await prisma.job.create({
    data: {
      organizationId,
      companyId: project.companyId,
      projectId: data.projectId,
      phaseId: data.phaseId || null,
      jobNumber,
      jobName,
      description: data.description,
      estimatedCost: toPaise(data.estimatedCost || 0),
      assignedTo: data.assignedTo || [],
      startDate: data.startDate ? new Date(data.startDate) : null,
      dueDate: data.dueDate ? new Date(data.dueDate) : null,
      progressMode: data.progressMode || 'HYBRID',
      billingPolicy: data.billingPolicy,
      status: 'OPEN',
    },
    include: {
      project: { select: { id: true, projectName: true, projectNumber: true } },
      phase: { select: { id: true, phaseName: true } },
    },
  });

  const users = (data.assignedTo && data.assignedTo.length > 0)
    ? await prisma.user.findMany({
        where: { id: { in: data.assignedTo } },
        select: { id: true, name: true, email: true },
      })
    : [];

  return serializeBigInt({ ...job, assignedUsers: users });
};

const listJobs = async (organizationId, { projectId, phaseId, companyId, assignedToUserId, skip, take, status }) => {
  const where = { organizationId };
  if (projectId) where.projectId = projectId;
  if (phaseId) where.phaseId = phaseId;
  if (companyId) where.companyId = companyId;
  if (status) where.status = status;
  if (assignedToUserId) {
    where.assignedTo = { has: assignedToUserId };
  }

  const [total, data] = await Promise.all([
    prisma.job.count({ where }),
    prisma.job.findMany({
      where,
      skip,
      take,
      orderBy: { createdAt: 'desc' },
      include: {
        project: { select: { id: true, projectName: true, projectNumber: true } },
        phase: { select: { id: true, phaseName: true } },
        _count: { select: { tasks: true, bills: true } },
      },
    }),
  ]);

  const allUserIds = Array.from(new Set(data.flatMap((j) => j.assignedTo || [])));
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

  const enrichedData = data.map((j) => ({
    ...j,
    assignedUsers: (j.assignedTo || []).map((id) => userMap[id]).filter(Boolean),
  }));

  return { total, data: serializeBigInt(enrichedData) };
};

const getJobDetails = async (organizationId, jobId) => {
  const job = await prisma.job.findFirst({
    where: { id: jobId, organizationId },
    include: {
      project: true,
      phase: true,
      tasks: {
        where: { taskLevel: 'TASK' },
        include: { subtasks: true },
      },
      bills: true,
    },
  });

  if (!job) {
    const err = new Error('Job not found');
    err.statusCode = 404;
    throw err;
  }

  const assignedUsers = (job.assignedTo && job.assignedTo.length > 0)
    ? await prisma.user.findMany({
        where: { id: { in: job.assignedTo } },
        select: { id: true, name: true, email: true },
      })
    : [];

  return serializeBigInt({ ...job, assignedUsers });
};

const assignEmployeesToJob = async (organizationId, jobId, userIds) => {
  const job = await prisma.job.findFirst({
    where: { id: jobId, organizationId },
  });

  if (!job) {
    const err = new Error('Job not found');
    err.statusCode = 404;
    throw err;
  }

  const updated = await prisma.job.update({
    where: { id: jobId },
    data: { assignedTo: userIds },
    include: {
      project: { select: { id: true, projectName: true, projectNumber: true } },
      phase: { select: { id: true, phaseName: true } },
      _count: { select: { tasks: true, bills: true } },
    },
  });

  const users = userIds.length > 0
    ? await prisma.user.findMany({
        where: { id: { in: userIds } },
        select: { id: true, name: true, email: true },
      })
    : [];

  return serializeBigInt({
    ...updated,
    assignedUsers: users,
  });
};

const updateJob = async (organizationId, jobId, data) => {
  const job = await prisma.job.findFirst({
    where: { id: jobId, organizationId },
  });

  if (!job) {
    const err = new Error('Job not found');
    err.statusCode = 404;
    throw err;
  }

  const updateData = { ...data };
  if (data.startDate) updateData.startDate = new Date(data.startDate);
  if (data.dueDate) updateData.dueDate = new Date(data.dueDate);
  if (data.estimatedCost !== undefined)
    updateData.estimatedCost = toPaise(data.estimatedCost);

  const updated = await prisma.job.update({
    where: { id: jobId },
    data: updateData,
  });

  return serializeBigInt(updated);
};

const updateJobStatus = async (organizationId, jobId, status) => {
  const job = await prisma.job.findFirst({
    where: { id: jobId, organizationId },
  });

  if (!job) {
    const err = new Error('Job not found');
    err.statusCode = 404;
    throw err;
  }

  return prisma.job.update({
    where: { id: jobId },
    data: { status },
  });
};

const getJobBillingSummary = async (organizationId, jobId) => {
  const job = await prisma.job.findFirst({
    where: { id: jobId, organizationId },
    include: {
      bills: {
        where: { status: { not: 'CANCELLED' } },
        select: {
          id: true,
          billNumber: true,
          billType: true,
          totalAmount: true,
          totalReceived: true,
          outstandingAmount: true,
          paymentStatus: true,
          status: true,
        },
      },
    },
  });

  if (!job) {
    const err = new Error('Job not found');
    err.statusCode = 404;
    throw err;
  }

  let totalBilled = 0n;
  let totalReceived = 0n;
  let totalOutstanding = 0n;

  for (const b of job.bills) {
    totalBilled += b.totalAmount;
    totalReceived += b.totalReceived;
    totalOutstanding += b.outstandingAmount;
  }

  return serializeBigInt({
    jobId: job.id,
    jobNumber: job.jobNumber,
    jobName: job.jobName,
    estimatedCost: job.estimatedCost,
    actualCost: job.actualCost,
    billingPolicy: job.billingPolicy,
    totalBilled,
    totalReceived,
    totalOutstanding,
    billsCount: job.bills.length,
    bills: job.bills,
  });
};

module.exports = {
  createJob,
  listJobs,
  getJobDetails,
  updateJob,
  updateJobStatus,
  getJobBillingSummary,
  assignEmployeesToJob,
};

