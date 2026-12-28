const prisma = require('../../config/prisma');
const { generateNumber } = require('../../utils/counter');
const { toPaise, serializeBigInt } = require('../../utils/money');

const createTender = async (organizationId, userId, data) => {
  const company = await prisma.company.findFirst({
    where: { id: data.companyId, organizationId },
  });

  if (!company) {
    const err = new Error('Company not found');
    err.statusCode = 404;
    throw err;
  }

  // Check unique tenderNumber per company
  const existing = await prisma.tender.findUnique({
    where: {
      organizationId_companyId_tenderNumber: {
        organizationId,
        companyId: data.companyId,
        tenderNumber: data.tenderNumber,
      },
    },
  });

  if (existing) {
    const err = new Error(`Tender number '${data.tenderNumber}' already exists`);
    err.statusCode = 409;
    throw err;
  }

  const tender = await prisma.tender.create({
    data: {
      organizationId,
      companyId: data.companyId,
      tenderNumber: data.tenderNumber,
      externalRefNumber: data.externalRefNumber,
      title: data.title,
      department: data.department,
      clientId: data.clientId || null,
      publicationDate: data.publicationDate ? new Date(data.publicationDate) : null,
      submissionDeadline: data.submissionDeadline
        ? new Date(data.submissionDeadline)
        : null,
      estimatedValue: toPaise(data.estimatedValue || 0),
      emdAmount: toPaise(data.emdAmount || 0),
      tenderFee: toPaise(data.tenderFee || 0),
      technicalProposal: data.technicalProposal || {},
      financialProposal: data.financialProposal || {},
      status: 'DRAFT',
      createdBy: userId,
    },
    include: {
      company: { select: { id: true, companyName: true, companyCode: true } },
      client: { select: { id: true, clientName: true, clientCode: true } },
    },
  });

  return serializeBigInt(tender);
};

const listTenders = async (organizationId, { companyId, skip, take, status, result, search }) => {
  const where = { organizationId };
  if (companyId) where.companyId = companyId;
  if (status) where.status = status;
  if (result) where.result = result;
  if (search) {
    where.OR = [
      { tenderNumber: { contains: search, mode: 'insensitive' } },
      { title: { contains: search, mode: 'insensitive' } },
    ];
  }

  const [total, data] = await Promise.all([
    prisma.tender.count({ where }),
    prisma.tender.findMany({
      where,
      skip,
      take,
      orderBy: { createdAt: 'desc' },
      include: {
        client: { select: { id: true, clientName: true, clientCode: true } },
        company: { select: { id: true, companyName: true, companyCode: true } },
      },
    }),
  ]);

  return { total, data: serializeBigInt(data) };
};

const getTenderDetails = async (organizationId, tenderId) => {
  const tender = await prisma.tender.findFirst({
    where: { id: tenderId, organizationId },
    include: {
      client: true,
      company: true,
      tenderDocuments: {
        include: { document: true },
      },
      creator: { select: { id: true, name: true, email: true } },
      convertedProject: { select: { id: true, projectNumber: true, projectName: true } },
    },
  });

  if (!tender) {
    const err = new Error('Tender not found');
    err.statusCode = 404;
    throw err;
  }

  return serializeBigInt(tender);
};

const updateTender = async (organizationId, tenderId, data) => {
  const tender = await prisma.tender.findFirst({
    where: { id: tenderId, organizationId },
  });

  if (!tender) {
    const err = new Error('Tender not found');
    err.statusCode = 404;
    throw err;
  }

  const updateData = { ...data };
  if (data.publicationDate) updateData.publicationDate = new Date(data.publicationDate);
  if (data.submissionDeadline)
    updateData.submissionDeadline = new Date(data.submissionDeadline);
  if (data.estimatedValue !== undefined)
    updateData.estimatedValue = toPaise(data.estimatedValue);
  if (data.emdAmount !== undefined) updateData.emdAmount = toPaise(data.emdAmount);
  if (data.tenderFee !== undefined) updateData.tenderFee = toPaise(data.tenderFee);

  const updated = await prisma.tender.update({
    where: { id: tenderId },
    data: updateData,
  });

  return serializeBigInt(updated);
};

const submitTender = async (organizationId, tenderId) => {
  const tender = await prisma.tender.findFirst({
    where: { id: tenderId, organizationId },
  });

  if (!tender) {
    const err = new Error('Tender not found');
    err.statusCode = 404;
    throw err;
  }

  const updated = await prisma.tender.update({
    where: { id: tenderId },
    data: { status: 'SUBMITTED' },
  });

  return serializeBigInt(updated);
};

const recordResult = async (organizationId, tenderId, result) => {
  const tender = await prisma.tender.findFirst({
    where: { id: tenderId, organizationId },
  });

  if (!tender) {
    const err = new Error('Tender not found');
    err.statusCode = 404;
    throw err;
  }

  const updated = await prisma.tender.update({
    where: { id: tenderId },
    data: {
      result,
      status: result === 'WON' ? 'WON' : 'LOST',
    },
  });

  return serializeBigInt(updated);
};

const convertToProject = async (organizationId, tenderId, projectData) => {
  const tender = await prisma.tender.findFirst({
    where: { id: tenderId, organizationId },
    include: { company: true },
  });

  if (!tender) {
    const err = new Error('Tender not found');
    err.statusCode = 404;
    throw err;
  }

  if (tender.result !== 'WON') {
    const err = new Error('Only won tenders can be converted to projects');
    err.statusCode = 400;
    err.errorCode = 'TENDER_NOT_WON';
    throw err;
  }

  if (tender.convertedProjectId) {
    const err = new Error('This tender has already been converted to a project');
    err.statusCode = 409;
    err.errorCode = 'ALREADY_CONVERTED';
    throw err;
  }

  const company = tender.company;
  const prefix = company.settings?.projectPrefix || 'PRJ';

  return prisma.$transaction(async (tx) => {
    const projectNumber = await generateNumber('project', company.id, prefix);

    const project = await tx.project.create({
      data: {
        organizationId,
        companyId: tender.companyId,
        projectNumber,
        projectName: projectData.projectName || tender.title,
        sourceType: 'TENDER',
        sourceId: tender.id,
        clientId: tender.clientId,
        description: tender.title,
        startDate: projectData.startDate ? new Date(projectData.startDate) : null,
        endDate: projectData.endDate ? new Date(projectData.endDate) : null,
        contractAmount: projectData.contractAmount
          ? toPaise(projectData.contractAmount)
          : tender.estimatedValue,
        budgetAmount: projectData.budgetAmount ? toPaise(projectData.budgetAmount) : 0n,
        projectManagerId: projectData.projectManagerId || null,
        status: 'ACTIVE',
      },
    });

    // 1. Create Job under Project
    const jobNumber = await generateNumber('job', company.id, 'JOB');
    const job = await tx.job.create({
      data: {
        organizationId,
        companyId: tender.companyId,
        projectId: project.id,
        jobNumber,
        jobName: `${project.projectName} - Execution Job`,
        description: tender.title || `Primary execution job for ${project.projectName}`,
        estimatedCost: project.contractAmount,
        startDate: project.startDate,
        dueDate: project.endDate,
        status: 'OPEN',
      },
    });

    // 2. Create Task under Job (Subtasks left to be added manually)
    await tx.task.create({
      data: {
        organizationId,
        companyId: tender.companyId,
        workType: 'PROJECT',
        projectId: project.id,
        jobId: job.id,
        taskLevel: 'TASK',
        title: 'Tender Execution & Delivery',
        description: tender.title || 'Deliver tender project scope',
        startDate: project.startDate,
        dueDate: project.endDate,
        priority: 'MEDIUM',
        status: 'OPEN',
      },
    });

    await tx.tender.update({
      where: { id: tenderId },
      data: {
        convertedProjectId: project.id,
      },
    });

    return serializeBigInt(project);
  });
};

const getTenderSummaryReport = async (organizationId, companyId) => {
  const where = { organizationId };
  if (companyId) where.companyId = companyId;

  const [total, wonCount, lostCount, submittedCount] = await Promise.all([
    prisma.tender.count({ where }),
    prisma.tender.count({ where: { ...where, result: 'WON' } }),
    prisma.tender.count({ where: { ...where, result: 'LOST' } }),
    prisma.tender.count({ where: { ...where, status: 'SUBMITTED' } }),
  ]);

  return { total, wonCount, lostCount, submittedCount };
};

module.exports = {
  createTender,
  listTenders,
  getTenderDetails,
  updateTender,
  submitTender,
  recordResult,
  convertToProject,
  getTenderSummaryReport,
};

