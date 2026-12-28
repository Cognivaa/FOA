const prisma = require('../../config/prisma');
const { generateNumber } = require('../../utils/counter');
const { calculateBillItems, validateJobBillingLimit } = require('../../services/billing.service');
const { serializeBigInt } = require('../../utils/money');

const createBill = async (organizationId, userId, data) => {
  const company = await prisma.company.findFirst({
    where: { id: data.companyId, organizationId },
  });

  if (!company) {
    const err = new Error('Company not found');
    err.statusCode = 404;
    throw err;
  }

  // Check billType constraints
  if (data.billType === 'DIRECT_CASH') {
    if (data.projectId || data.jobId) {
      const err = new Error('Direct cash billing cannot be linked to projects or jobs');
      err.statusCode = 400;
      throw err;
    }
  } else if (data.billType === 'JOB_WISE') {
    if (!data.jobId || !data.projectId) {
      const err = new Error('projectId and jobId are required for JOB_WISE billing');
      err.statusCode = 400;
      throw err;
    }

    // Enforce SINGLE_FINAL billing rule
    await validateJobBillingLimit(organizationId, data.jobId);
  }

  // Compute calculated amounts on backend
  const { items, mainAmount, taxAmount, totalAmount } = calculateBillItems(data.items);

  // Generate sequential bill number
  const prefix = company.settings?.billPrefix || 'INV';
  const billNumber = await generateNumber('bill', company.id, prefix);

  // Get active payment allocation method from org settings
  const orgSettings = await prisma.organizationSettings.findUnique({
    where: { organizationId },
  });
  const allocationMethod = orgSettings?.paymentAllocationMethod || 'INVOICE_LEVEL';

  const requiresApproval = orgSettings?.billApprovalEnabled ?? false;

  let clientId = data.clientId || null;
  if (!clientId && data.projectId) {
    const project = await prisma.project.findFirst({
      where: { id: data.projectId, organizationId },
      select: { clientId: true },
    });
    if (project?.clientId) {
      clientId = project.clientId;
    }
  }

  return prisma.$transaction(async (tx) => {
    const bill = await tx.bill.create({
      data: {
        organizationId,
        companyId: data.companyId,
        billNumber,
        billType: data.billType,
        projectId: data.projectId || null,
        phaseId: data.phaseId || null,
        jobId: data.jobId || null,
        clientId,
        billDate: new Date(data.billDate),
        dueDate: data.dueDate ? new Date(data.dueDate) : null,
        mainAmount,
        discountAmount: 0n,
        taxAmount,
        totalAmount,
        totalReceived: 0n,
        outstandingAmount: totalAmount,
        paymentAllocationMethod: allocationMethod,
        paymentStatus: 'PENDING',
        status: requiresApproval ? 'DRAFT' : 'ISSUED',
        createdBy: userId,
        billItems: {
          create: items,
        },
      },
      include: {
        billItems: true,
        client: { select: { id: true, clientName: true, clientCode: true } },
        company: { select: { id: true, companyName: true, companyCode: true } },
      },
    });

    return serializeBigInt(bill);
  });
};

const listBills = async (organizationId, { companyId, clientId, projectId, jobId, billType, paymentStatus, status, skip, take }) => {
  const where = { organizationId };
  if (companyId) where.companyId = companyId;
  if (clientId) where.clientId = clientId;
  if (projectId) where.projectId = projectId;
  if (jobId) where.jobId = jobId;
  if (billType) where.billType = billType;
  if (paymentStatus) where.paymentStatus = paymentStatus;
  if (status) where.status = status;

  const [total, data] = await Promise.all([
    prisma.bill.count({ where }),
    prisma.bill.findMany({
      where,
      skip,
      take,
      orderBy: { createdAt: 'desc' },
      include: {
        client: { select: { id: true, clientName: true, clientCode: true } },
        company: { select: { id: true, companyName: true, companyCode: true } },
        project: { select: { id: true, projectName: true, projectNumber: true } },
        job: { select: { id: true, jobName: true, jobNumber: true } },
        _count: { select: { payments: true } },
      },
    }),
  ]);

  return { total, data: serializeBigInt(data) };
};

const getBillDetails = async (organizationId, billId) => {
  const bill = await prisma.bill.findFirst({
    where: { id: billId, organizationId },
    include: {
      billItems: { orderBy: { sortOrder: 'asc' } },
      client: true,
      company: true,
      project: { select: { id: true, projectName: true, projectNumber: true } },
      job: { select: { id: true, jobName: true, jobNumber: true } },
      payments: {
        where: { status: { not: 'REVERSED' } },
        orderBy: { paymentDate: 'desc' },
      },
      creator: { select: { id: true, name: true, email: true } },
    },
  });

  if (!bill) {
    const err = new Error('Bill not found');
    err.statusCode = 404;
    throw err;
  }

  return serializeBigInt(bill);
};

const submitBill = async (organizationId, billId) => {
  const bill = await prisma.bill.findFirst({
    where: { id: billId, organizationId },
  });

  if (!bill) {
    const err = new Error('Bill not found');
    err.statusCode = 404;
    throw err;
  }

  if (bill.status !== 'DRAFT') {
    const err = new Error('Only draft bills can be submitted');
    err.statusCode = 400;
    throw err;
  }

  const settings = await prisma.organizationSettings.findUnique({
    where: { organizationId },
  });

  const requiresApproval = settings?.billApprovalEnabled ?? false;

  if (requiresApproval) {
    await prisma.approval.create({
      data: {
        organizationId,
        companyId: bill.companyId,
        module: 'BILL',
        recordId: billId,
        status: 'PENDING',
      },
    });

    const updated = await prisma.bill.update({
      where: { id: billId },
      data: { status: 'SUBMITTED', approvalStatus: 'PENDING' },
    });
    return serializeBigInt(updated);
  } else {
    // Automatically approve and issue bill
    const updated = await prisma.bill.update({
      where: { id: billId },
      data: { status: 'ISSUED', approvalStatus: 'APPROVED' },
    });
    return serializeBigInt(updated);
  }
};

const approveBill = async (organizationId, billId) => {
  const bill = await prisma.bill.findFirst({
    where: { id: billId, organizationId },
  });

  if (!bill) {
    const err = new Error('Bill not found');
    err.statusCode = 404;
    throw err;
  }

  const updated = await prisma.bill.update({
    where: { id: billId },
    data: { status: 'ISSUED', approvalStatus: 'APPROVED' },
  });

  await prisma.approval.updateMany({
    where: { organizationId, module: 'BILL', recordId: billId },
    data: { status: 'APPROVED' },
  });

  return serializeBigInt(updated);
};

const cancelBill = async (organizationId, billId) => {
  const bill = await prisma.bill.findFirst({
    where: { id: billId, organizationId },
  });

  if (!bill) {
    const err = new Error('Bill not found');
    err.statusCode = 404;
    throw err;
  }

  if (bill.totalReceived > 0n) {
    const err = new Error(
      'Cannot cancel a bill that has received payments. Please reverse payments first.'
    );
    err.statusCode = 400;
    throw err;
  }

  const updated = await prisma.bill.update({
    where: { id: billId },
    data: { status: 'CANCELLED' },
  });

  return serializeBigInt(updated);
};

const getBillFinancialBreakdown = async (organizationId, billId) => {
  const bill = await prisma.bill.findFirst({
    where: { id: billId, organizationId },
    include: {
      payments: {
        where: { status: 'APPROVED' },
        include: { paymentAllocations: true },
      },
    },
  });

  if (!bill) {
    const err = new Error('Bill not found');
    err.statusCode = 404;
    throw err;
  }

  let totalMainAllocated = 0n;
  let totalTaxAllocated = 0n;

  for (const p of bill.payments) {
    for (const alloc of p.paymentAllocations) {
      totalMainAllocated += alloc.mainAmountAllocated;
      totalTaxAllocated += alloc.taxAmountAllocated;
    }
  }

  return serializeBigInt({
    billId: bill.id,
    billNumber: bill.billNumber,
    totalAmount: bill.totalAmount,
    mainAmount: bill.mainAmount,
    taxAmount: bill.taxAmount,
    totalReceived: bill.totalReceived,
    outstandingAmount: bill.outstandingAmount,
    totalMainAllocated,
    totalTaxAllocated,
    paymentStatus: bill.paymentStatus,
    allocationMethod: bill.paymentAllocationMethod,
  });
};

module.exports = {
  createBill,
  listBills,
  getBillDetails,
  submitBill,
  approveBill,
  cancelBill,
  getBillFinancialBreakdown,
};

