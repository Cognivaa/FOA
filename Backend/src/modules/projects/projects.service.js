const prisma = require('../../config/prisma');
const { generateNumber } = require('../../utils/counter');
const { toPaise, serializeBigInt } = require('../../utils/money');

const createManualProject = async (organizationId, userId, data) => {
  const company = await prisma.company.findFirst({
    where: { id: data.companyId, organizationId },
  });

  if (!company) {
    const err = new Error('Company not found');
    err.statusCode = 404;
    throw err;
  }

  const prefix = company.settings?.projectPrefix || 'PRJ';
  const projectNumber = await generateNumber('project', company.id, prefix);

  return prisma.$transaction(async (tx) => {
    const project = await tx.project.create({
      data: {
        organizationId,
        companyId: data.companyId,
        projectNumber,
        projectName: data.projectName,
        sourceType: 'MANUAL',
        clientId: data.clientId || null,
        description: data.description,
        startDate: data.startDate ? new Date(data.startDate) : null,
        endDate: data.endDate ? new Date(data.endDate) : null,
        contractAmount: toPaise(data.contractAmount || 0),
        budgetAmount: toPaise(data.budgetAmount || 0),
        progressMode: data.progressMode,
        projectManagerId: data.projectManagerId || null,
        status: 'ACTIVE',
      },
      include: {
        client: { select: { id: true, clientName: true, clientCode: true } },
        company: { select: { id: true, companyName: true, companyCode: true } },
      },
    });

    // 1. Create default Job under Project
    const jobNumber = await generateNumber('job', company.id, 'JOB');
    const job = await tx.job.create({
      data: {
        organizationId,
        companyId: data.companyId,
        projectId: project.id,
        jobNumber,
        jobName: `${project.projectName} - Execution Job`,
        description: project.description || `Primary execution job for ${project.projectName}`,
        estimatedCost: toPaise(data.contractAmount || 0),
        startDate: project.startDate,
        dueDate: project.endDate,
        status: 'OPEN',
      },
    });

    // 2. Create default Task under Job (Subtasks left to be added manually)
    await tx.task.create({
      data: {
        organizationId,
        companyId: data.companyId,
        workType: 'PROJECT',
        projectId: project.id,
        jobId: job.id,
        taskLevel: 'TASK',
        title: 'Project Execution & Delivery',
        description: project.description || 'Deliver project scope of work',
        startDate: project.startDate,
        dueDate: project.endDate,
        priority: 'MEDIUM',
        status: 'OPEN',
        createdBy: userId,
      },
    });

    return serializeBigInt(project);
  });
};

const listProjects = async (organizationId, { companyId, skip, take, status, search }) => {
  const where = { organizationId };
  if (companyId) where.companyId = companyId;
  if (status) where.status = status;
  if (search) {
    where.OR = [
      { projectNumber: { contains: search, mode: 'insensitive' } },
      { projectName: { contains: search, mode: 'insensitive' } },
    ];
  }

  const [total, data] = await Promise.all([
    prisma.project.count({ where }),
    prisma.project.findMany({
      where,
      skip,
      take,
      orderBy: { createdAt: 'desc' },
      include: {
        client: { select: { id: true, clientName: true, clientCode: true } },
        company: { select: { id: true, companyName: true, companyCode: true } },
        projectManager: { select: { id: true, name: true, email: true } },
        _count: {
          select: { phases: true, jobs: true, tasks: true },
        },
      },
    }),
  ]);

  return { total, data: serializeBigInt(data) };
};

const getProjectDetails = async (organizationId, projectId) => {
  const project = await prisma.project.findFirst({
    where: { id: projectId, organizationId },
    include: {
      client: true,
      company: true,
      projectManager: { select: { id: true, name: true, email: true } },
      phases: {
        orderBy: { sequence: 'asc' },
        include: {
          jobs: {
            orderBy: { createdAt: 'asc' },
            include: {
              _count: { select: { tasks: true } },
            },
          },
        },
      },
      jobs: {
        where: { phaseId: null }, // Jobs directly attached without phase
        include: {
          _count: { select: { tasks: true } },
        },
      },
      bills: {
        select: {
          id: true,
          billNumber: true,
          totalAmount: true,
          totalReceived: true,
          outstandingAmount: true,
          paymentStatus: true,
        },
      },
    },
  });

  if (!project) {
    const err = new Error('Project not found');
    err.statusCode = 404;
    throw err;
  }

  return serializeBigInt(project);
};

const updateProject = async (organizationId, projectId, data) => {
  const project = await prisma.project.findFirst({
    where: { id: projectId, organizationId },
  });

  if (!project) {
    const err = new Error('Project not found');
    err.statusCode = 404;
    throw err;
  }

  const updateData = { ...data };
  if (data.startDate) updateData.startDate = new Date(data.startDate);
  if (data.endDate) updateData.endDate = new Date(data.endDate);
  if (data.contractAmount !== undefined)
    updateData.contractAmount = toPaise(data.contractAmount);
  if (data.budgetAmount !== undefined)
    updateData.budgetAmount = toPaise(data.budgetAmount);

  const updated = await prisma.project.update({
    where: { id: projectId },
    data: updateData,
  });

  return serializeBigInt(updated);
};

const updateProjectStatus = async (organizationId, projectId, status) => {
  const project = await prisma.project.findFirst({
    where: { id: projectId, organizationId },
  });

  if (!project) {
    const err = new Error('Project not found');
    err.statusCode = 404;
    throw err;
  }

  return prisma.project.update({
    where: { id: projectId },
    data: { status },
  });
};

// ============================================================
// Phase sub-operations
// ============================================================

const createPhase = async (organizationId, projectId, data) => {
  const project = await prisma.project.findFirst({
    where: { id: projectId, organizationId },
  });

  if (!project) {
    const err = new Error('Project not found');
    err.statusCode = 404;
    throw err;
  }

  return prisma.projectPhase.create({
    data: {
      organizationId,
      companyId: project.companyId,
      projectId,
      phaseName: data.phaseName,
      sequence: data.sequence,
      startDate: data.startDate ? new Date(data.startDate) : null,
      endDate: data.endDate ? new Date(data.endDate) : null,
      progressMode: data.progressMode,
    },
  });
};

const listPhases = async (organizationId, projectId) => {
  return prisma.projectPhase.findMany({
    where: { organizationId, projectId },
    orderBy: { sequence: 'asc' },
    include: {
      jobs: { orderBy: { createdAt: 'asc' } },
    },
  });
};

const updatePhase = async (organizationId, phaseId, data) => {
  const phase = await prisma.projectPhase.findFirst({
    where: { id: phaseId, organizationId },
  });

  if (!phase) {
    const err = new Error('Phase not found');
    err.statusCode = 404;
    throw err;
  }

  const updateData = { ...data };
  if (data.startDate) updateData.startDate = new Date(data.startDate);
  if (data.endDate) updateData.endDate = new Date(data.endDate);

  return prisma.projectPhase.update({
    where: { id: phaseId },
    data: updateData,
  });
};

module.exports = {
  createManualProject,
  listProjects,
  getProjectDetails,
  updateProject,
  updateProjectStatus,
  createPhase,
  listPhases,
  updatePhase,
};

