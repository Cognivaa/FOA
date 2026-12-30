const prisma = require('../../config/prisma');
const { generateNumber } = require('../../utils/counter');
const { toPaise, calculateTax, serializeBigInt } = require('../../utils/money');
const {
  normalizeQuotationWriteData,
  extractQuotationMetadata,
} = require('../../utils/quotation-meta');

/**
 * Calculates item totals and aggregates for a quotation
 */
const calculateQuotationTotals = (rawItems) => {
  let subtotal = 0n;
  let discountTotal = 0n;
  let taxTotal = 0n;

  const items = rawItems.map((item, index) => {
    const ratePaise = toPaise(item.rate);
    const quantity = item.quantity;
    const grossAmount = BigInt(Math.round(Number(ratePaise) * quantity));
    const discountPaise = toPaise(item.discountAmount || 0);
    const taxableAmount = grossAmount > discountPaise ? grossAmount - discountPaise : 0n;
    const taxAmount = calculateTax(taxableAmount, item.taxRate);
    const totalAmount = taxableAmount + taxAmount;

    subtotal += grossAmount;
    discountTotal += discountPaise;
    taxTotal += taxAmount;

    return {
      description: item.description,
      quantity: item.quantity,
      unit: item.unit,
      rate: ratePaise,
      discountAmount: discountPaise,
      taxableAmount,
      taxRate: item.taxRate,
      taxAmount,
      totalAmount,
      sortOrder: index + 1,
    };
  });

  const grandTotal = subtotal - discountTotal + taxTotal;

  return { items, subtotal, discountTotal, taxTotal, grandTotal };
};

const createQuotation = async (organizationId, userId, data) => {
  const company = await prisma.company.findFirst({
    where: { id: data.companyId, organizationId },
  });

  if (!company) {
    const err = new Error('Company not found');
    err.statusCode = 404;
    throw err;
  }

  // Client validation
  const client = await prisma.client.findFirst({
    where: { id: data.clientId, organizationId, companyId: data.companyId },
  });

  if (!client) {
    const err = new Error('Client not found in this company');
    err.statusCode = 404;
    throw err;
  }

  // Generate quotation number
  const prefix = company.settings?.quotationPrefix || 'QUO';
  const quotationNumber = await generateNumber('quotation', company.id, prefix);

  // Compute calculated amounts
  const { items, subtotal, discountTotal, taxTotal, grandTotal } =
    calculateQuotationTotals(data.items);

  const structuredFields = normalizeQuotationWriteData(data);

  const quotation = await prisma.quotation.create({
    data: {
      organizationId,
      companyId: data.companyId,
      quotationNumber,
      clientId: data.clientId,
      projectName: data.projectName || data.title,
      ...structuredFields,
      quotationDate: data.quotationDate ? new Date(data.quotationDate) : new Date(),
      validUntil: data.validUntil ? new Date(data.validUntil) : null,
      termsAndConditions: data.termsAndConditions,
      subtotal,
      discountTotal,
      taxTotal,
      grandTotal,
      status: 'DRAFT',
      createdBy: userId,
      items: {
        create: items,
      },
    },
    include: {
      items: true,
      client: true,
      company: { select: { id: true, companyName: true, companyCode: true } },
    },
  });

  return serializeBigInt(quotation);
};

const listQuotations = async (
  organizationId,
  { companyId, skip, take, status, quotationType, search }
) => {
  const where = { organizationId };
  if (companyId) where.companyId = companyId;
  if (status) where.status = status;
  if (quotationType) where.quotationType = String(quotationType).toUpperCase();
  if (search) {
    where.OR = [
      { quotationNumber: { contains: search, mode: 'insensitive' } },
      { projectName: { contains: search, mode: 'insensitive' } },
      { tenderNumber: { contains: search, mode: 'insensitive' } },
      { tenderDepartment: { contains: search, mode: 'insensitive' } },
    ];
  }

  const [total, data] = await Promise.all([
    prisma.quotation.count({ where }),
    prisma.quotation.findMany({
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

const getQuotationDetails = async (organizationId, quotationId) => {
  const quotation = await prisma.quotation.findFirst({
    where: { id: quotationId, organizationId },
    include: {
      items: { orderBy: { sortOrder: 'asc' } },
      client: true,
      company: true,
      creator: { select: { id: true, name: true, email: true } },
      convertedProject: { select: { id: true, projectNumber: true, projectName: true } },
    },
  });

  if (!quotation) {
    const err = new Error('Quotation not found');
    err.statusCode = 404;
    throw err;
  }

  return serializeBigInt(quotation);
};

const updateQuotation = async (organizationId, quotationId, data) => {
  const existing = await prisma.quotation.findFirst({
    where: { id: quotationId, organizationId },
  });

  if (!existing) {
    const err = new Error('Quotation not found');
    err.statusCode = 404;
    throw err;
  }

  if (existing.status !== 'DRAFT') {
    const err = new Error('Only draft quotations can be modified');
    err.statusCode = 400;
    throw err;
  }

  return prisma.$transaction(async (tx) => {
    const updateData = normalizeQuotationWriteData(data, { isUpdate: true });
    if (data.projectName !== undefined) updateData.projectName = data.projectName;
    if (data.quotationDate) updateData.quotationDate = new Date(data.quotationDate);
    if (data.validUntil) updateData.validUntil = new Date(data.validUntil);
    if (data.termsAndConditions !== undefined) updateData.termsAndConditions = data.termsAndConditions;
    if (data.clientId) updateData.clientId = data.clientId;

    if (data.items) {
      // Recompute items
      const { items, subtotal, discountTotal, taxTotal, grandTotal } =
        calculateQuotationTotals(data.items);

      updateData.subtotal = subtotal;
      updateData.discountTotal = discountTotal;
      updateData.taxTotal = taxTotal;
      updateData.grandTotal = grandTotal;

      await tx.quotationItem.deleteMany({ where: { quotationId } });
      await tx.quotationItem.createMany({
        data: items.map((it) => ({ ...it, quotationId })),
      });
    }

    const updated = await tx.quotation.update({
      where: { id: quotationId },
      data: updateData,
      include: { items: true, client: true },
    });

    return serializeBigInt(updated);
  });
};

const deleteQuotation = async (organizationId, quotationId) => {
  const quotation = await prisma.quotation.findFirst({
    where: { id: quotationId, organizationId },
  });

  if (!quotation) {
    const err = new Error('Quotation not found');
    err.statusCode = 404;
    throw err;
  }

  if (quotation.status !== 'DRAFT') {
    const err = new Error('Only draft quotations can be deleted');
    err.statusCode = 400;
    throw err;
  }

  return prisma.quotation.delete({ where: { id: quotationId } });
};

const submitQuotation = async (organizationId, quotationId) => {
  const quotation = await prisma.quotation.findFirst({
    where: { id: quotationId, organizationId },
  });

  if (!quotation) {
    const err = new Error('Quotation not found');
    err.statusCode = 404;
    throw err;
  }

  if (quotation.status !== 'DRAFT') {
    const err = new Error('Only draft quotations can be submitted');
    err.statusCode = 400;
    throw err;
  }

  // Check if approval workflow is enabled in org settings
  const settings = await prisma.organizationSettings.findUnique({
    where: { organizationId },
  });

  const requiresApproval = settings?.quotationApprovalEnabled ?? false;

  if (requiresApproval) {
    // Create Approval record
    await prisma.approval.create({
      data: {
        organizationId,
        companyId: quotation.companyId,
        module: 'QUOTATION',
        recordId: quotationId,
        status: 'PENDING',
      },
    });

    const updated = await prisma.quotation.update({
      where: { id: quotationId },
      data: { status: 'SUBMITTED', approvalStatus: 'PENDING' },
    });
    return serializeBigInt(updated);
  } else {
    // Directly approved
    const updated = await prisma.quotation.update({
      where: { id: quotationId },
      data: { status: 'APPROVED', approvalStatus: 'APPROVED' },
    });
    return serializeBigInt(updated);
  }
};

const approveQuotation = async (organizationId, quotationId) => {
  const quotation = await prisma.quotation.findFirst({
    where: { id: quotationId, organizationId },
  });

  if (!quotation) {
    const err = new Error('Quotation not found');
    err.statusCode = 404;
    throw err;
  }

  const updated = await prisma.quotation.update({
    where: { id: quotationId },
    data: { status: 'APPROVED', approvalStatus: 'APPROVED' },
  });

  await prisma.approval.updateMany({
    where: { organizationId, module: 'QUOTATION', recordId: quotationId },
    data: { status: 'APPROVED' },
  });

  return serializeBigInt(updated);
};

const rejectQuotation = async (organizationId, quotationId) => {
  const quotation = await prisma.quotation.findFirst({
    where: { id: quotationId, organizationId },
  });

  if (!quotation) {
    const err = new Error('Quotation not found');
    err.statusCode = 404;
    throw err;
  }

  const updated = await prisma.quotation.update({
    where: { id: quotationId },
    data: { status: 'REJECTED', approvalStatus: 'REJECTED' },
  });

  await prisma.approval.updateMany({
    where: { organizationId, module: 'QUOTATION', recordId: quotationId },
    data: { status: 'REJECTED' },
  });

  return serializeBigInt(updated);
};

const markQuotationSent = async (organizationId, quotationId) => {
  const quotation = await prisma.quotation.findFirst({
    where: { id: quotationId, organizationId },
  });

  if (!quotation) {
    const err = new Error('Quotation not found');
    err.statusCode = 404;
    throw err;
  }

  const updated = await prisma.quotation.update({
    where: { id: quotationId },
    data: { status: 'SENT' },
  });

  return serializeBigInt(updated);
};

const convertToProject = async (organizationId, quotationId, projectData) => {
  const quotation = await prisma.quotation.findFirst({
    where: { id: quotationId, organizationId },
    include: { company: true, items: { orderBy: { sortOrder: 'asc' } } },
  });

  if (!quotation) {
    const err = new Error('Quotation not found');
    err.statusCode = 404;
    throw err;
  }

  if (quotation.convertedProjectId) {
    const err = new Error('This quotation has already been converted to a project');
    err.statusCode = 409;
    err.errorCode = 'ALREADY_CONVERTED';
    throw err;
  }

  const company = quotation.company;
  const prefix = company.settings?.projectPrefix || 'PRJ';
  const meta = extractQuotationMetadata(quotation);
  const projectDescription = meta.cleanDescription || meta.docMeta?.scopeOfWork || null;

  return prisma.$transaction(async (tx) => {
    // Generate project number
    const projectNumber = await generateNumber('project', company.id, prefix);

    const project = await tx.project.create({
      data: {
        organizationId,
        companyId: quotation.companyId,
        projectNumber,
        projectName: projectData.projectName || quotation.projectName,
        sourceType: 'QUOTATION',
        sourceId: quotation.id,
        clientId: quotation.clientId,
        description: projectDescription,
        startDate: projectData.startDate ? new Date(projectData.startDate) : null,
        endDate: projectData.endDate ? new Date(projectData.endDate) : null,
        contractAmount: quotation.grandTotal,
        budgetAmount: projectData.budgetAmount ? toPaise(projectData.budgetAmount) : 0n,
        projectManagerId: projectData.projectManagerId || null,
        status: 'ACTIVE',
      },
    });

    // Create Job(s) under Project directly from Quotation Items
    if (quotation.items && quotation.items.length > 0) {
      for (const item of quotation.items) {
        const jobNumber = await generateNumber('job', company.id, 'JOB');
        await tx.job.create({
          data: {
            organizationId,
            companyId: quotation.companyId,
            projectId: project.id,
            jobNumber,
            jobName: item.description,
            description: `Quotation Scope: Qty ${item.quantity} ${item.unit || ''} @ ₹${(Number(item.rate || 0) / 100).toFixed(2)}`,
            estimatedCost: item.totalAmount || item.taxableAmount || 0n,
            startDate: project.startDate,
            dueDate: project.endDate,
            status: 'OPEN',
          },
        });
      }
    } else {
      const jobNumber = await generateNumber('job', company.id, 'JOB');
      await tx.job.create({
        data: {
          organizationId,
          companyId: quotation.companyId,
          projectId: project.id,
          jobNumber,
          jobName: `${project.projectName} - Job 1`,
          description: projectDescription || `Primary execution job for ${project.projectName}`,
          estimatedCost: quotation.grandTotal,
          startDate: project.startDate,
          dueDate: project.endDate,
          status: 'OPEN',
        },
      });
    }

    // Note: Tasks and subtasks are created manually by users under each Job.

    // Mark quotation as converted
    await tx.quotation.update({
      where: { id: quotationId },
      data: {
        status: 'CONVERTED',
        convertedProjectId: project.id,
      },
    });

    return serializeBigInt(project);
  });
};

const getQuotationSummaryReport = async (organizationId, companyId) => {
  const where = { organizationId };
  if (companyId) where.companyId = companyId;

  const [totalQuotations, draftCount, approvedCount, convertedCount] =
    await Promise.all([
      prisma.quotation.count({ where }),
      prisma.quotation.count({ where: { ...where, status: 'DRAFT' } }),
      prisma.quotation.count({ where: { ...where, status: 'APPROVED' } }),
      prisma.quotation.count({ where: { ...where, status: 'CONVERTED' } }),
    ]);

  return {
    totalQuotations,
    draftCount,
    approvedCount,
    convertedCount,
  };
};

module.exports = {
  createQuotation,
  listQuotations,
  getQuotationDetails,
  updateQuotation,
  deleteQuotation,
  submitQuotation,
  approveQuotation,
  rejectQuotation,
  markQuotationSent,
  convertToProject,
  getQuotationSummaryReport,
};

