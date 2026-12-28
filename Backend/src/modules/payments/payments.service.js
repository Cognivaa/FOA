const prisma = require('../../config/prisma');
const { generateNumber } = require('../../utils/counter');
const {
  toPaise,
  allocateComponentWise,
  serializeBigInt,
} = require('../../utils/money');

const receivePayment = async (organizationId, userId, data) => {
  const bill = await prisma.bill.findFirst({
    where: { id: data.billId, organizationId },
    include: { company: true },
  });

  if (!bill) {
    const err = new Error('Bill not found');
    err.statusCode = 404;
    throw err;
  }

  if (bill.status === 'CANCELLED' || bill.status === 'DRAFT') {
    const err = new Error(`Cannot receive payment for bill with status: ${bill.status}`);
    err.statusCode = 400;
    throw err;
  }

  const paymentPaise = toPaise(data.amount);

  if (paymentPaise > bill.outstandingAmount) {
    const err = new Error(
      `Payment amount exceeds outstanding bill balance of ₹${Number(bill.outstandingAmount) / 100}`
    );
    err.statusCode = 400;
    err.errorCode = 'EXCEEDS_OUTSTANDING';
    throw err;
  }

  // Check partial payment configuration
  const orgSettings = await prisma.organizationSettings.findUnique({
    where: { organizationId },
  });

  if (paymentPaise < bill.outstandingAmount) {
    // Partial payment attempt
    const allowPartial = orgSettings?.billingSettings?.partialPaymentEnabled ?? true;
    if (!allowPartial) {
      const err = new Error('Partial payments are disabled for this organization');
      err.statusCode = 400;
      throw err;
    }
  }

  const requiresApproval = orgSettings?.paymentApprovalEnabled ?? false;
  const allocationMethod = bill.paymentAllocationMethod || 'INVOICE_LEVEL';

  // Compute component-wise allocation if method B, else invoice-level
  let mainAllocated = 0n;
  let taxAllocated = 0n;

  if (allocationMethod === 'COMPONENT_WISE') {
    const alloc = allocateComponentWise(paymentPaise, bill.mainAmount, bill.taxAmount);
    mainAllocated = alloc.mainAllocated;
    taxAllocated = alloc.taxAllocated;
  } else {
    // INVOICE_LEVEL: all applied against invoice total
    mainAllocated = paymentPaise;
    taxAllocated = 0n;
  }

  const company = bill.company;
  const prefix = company.settings?.receiptPrefix || 'REC';
  const paymentNumber = await generateNumber('payment', company.id, prefix);

  return prisma.$transaction(async (tx) => {
    // 1. Create Payment record
    const payment = await tx.payment.create({
      data: {
        organizationId,
        companyId: bill.companyId,
        paymentNumber,
        billId: bill.id,
        paymentDate: new Date(data.paymentDate),
        amount: paymentPaise,
        paymentMode: data.paymentMode,
        transactionReference: data.transactionReference || null,
        status: requiresApproval ? 'PENDING' : 'APPROVED',
        receivedBy: userId,
        remarks: data.remarks || null,
      },
    });

    // 2. Create Payment Allocation record
    await tx.paymentAllocation.create({
      data: {
        organizationId,
        companyId: bill.companyId,
        paymentId: payment.id,
        billId: bill.id,
        mainAmountAllocated: mainAllocated,
        taxAmountAllocated: taxAllocated,
        totalAllocated: paymentPaise,
        allocationMethod,
      },
    });

    // 3. If approval is NOT required, immediately apply to bill and write ledger entry
    if (!requiresApproval) {
      const newReceived = bill.totalReceived + paymentPaise;
      const newOutstanding = bill.totalAmount > newReceived ? bill.totalAmount - newReceived : 0n;
      const paymentStatus =
        newOutstanding === 0n
          ? 'PAID'
          : newReceived > 0n
          ? 'PARTIALLY_PAID'
          : 'PENDING';

      await tx.bill.update({
        where: { id: bill.id },
        data: {
          totalReceived: newReceived,
          outstandingAmount: newOutstanding,
          paymentStatus,
        },
      });

      // Write balanced journal ledger entry
      await tx.financialLedgerEntry.create({
        data: {
          organizationId,
          companyId: bill.companyId,
          transactionType: 'PAYMENT_RECEIVED',
          sourceType: 'PAYMENT',
          sourceId: payment.id,
          amount: paymentPaise,
          entryDate: new Date(data.paymentDate),
          status: 'POSTED',
          createdBy: userId,
        },
      });
    } else {
      // Create Approval Request
      await tx.approval.create({
        data: {
          organizationId,
          companyId: bill.companyId,
          module: 'PAYMENT',
          recordId: payment.id,
          status: 'PENDING',
        },
      });
    }

    return serializeBigInt(payment);
  });
};

const listPayments = async (organizationId, { companyId, billId, skip, take }) => {
  const where = { organizationId };
  if (companyId) where.companyId = companyId;
  if (billId) where.billId = billId;

  const [total, data] = await Promise.all([
    prisma.payment.count({ where }),
    prisma.payment.findMany({
      where,
      skip,
      take,
      orderBy: { paymentDate: 'desc' },
      include: {
        bill: {
          select: {
            id: true,
            billNumber: true,
            billType: true,
            billDate: true,
            dueDate: true,
            mainAmount: true,
            taxAmount: true,
            totalAmount: true,
            totalReceived: true,
            outstandingAmount: true,
            paymentStatus: true,
            status: true,
            client: { select: { id: true, clientName: true, clientCode: true, phone: true } },
            project: { select: { id: true, projectName: true, projectNumber: true } },
            job: { select: { id: true, jobName: true, jobNumber: true } },
          },
        },
        company: { select: { id: true, companyName: true, companyCode: true } },
        receiver: { select: { id: true, name: true, email: true } },
        paymentAllocations: true,
      },
    }),
  ]);

  return { total, data: serializeBigInt(data) };
};

const getPaymentDetails = async (organizationId, paymentId) => {
  const payment = await prisma.payment.findFirst({
    where: { id: paymentId, organizationId },
    include: {
      bill: {
        include: {
          client: true,
          project: { select: { id: true, projectName: true, projectNumber: true } },
          job: { select: { id: true, jobName: true, jobNumber: true } },
        },
      },
      company: true,
      receiver: { select: { id: true, name: true, email: true } },
      paymentAllocations: true,
    },
  });

  if (!payment) {
    const err = new Error('Payment not found');
    err.statusCode = 404;
    throw err;
  }

  return serializeBigInt(payment);
};

const reversePayment = async (organizationId, userId, paymentId, remarks) => {
  const payment = await prisma.payment.findFirst({
    where: { id: paymentId, organizationId },
    include: { bill: true },
  });

  if (!payment) {
    const err = new Error('Payment not found');
    err.statusCode = 404;
    throw err;
  }

  if (payment.status !== 'APPROVED') {
    const err = new Error('Only approved payments can be reversed');
    err.statusCode = 400;
    throw err;
  }

  return prisma.$transaction(async (tx) => {
    // 1. Mark payment as reversed
    await tx.payment.update({
      where: { id: paymentId },
      data: { status: 'REVERSED', remarks: `${payment.remarks ? payment.remarks + ' | ' : ''}REVERSED: ${remarks}` },
    });

    // 2. Adjust bill outstanding and received amount
    const bill = payment.bill;
    const newReceived = bill.totalReceived > payment.amount ? bill.totalReceived - payment.amount : 0n;
    const newOutstanding = bill.totalAmount > newReceived ? bill.totalAmount - newReceived : 0n;
    const paymentStatus =
      newOutstanding === 0n
        ? 'PAID'
        : newReceived > 0n
        ? 'PARTIALLY_PAID'
        : 'PENDING';

    await tx.bill.update({
      where: { id: bill.id },
      data: {
        totalReceived: newReceived,
        outstandingAmount: newOutstanding,
        paymentStatus,
      },
    });

    // 3. Create reversing ledger entry
    await tx.financialLedgerEntry.create({
      data: {
        organizationId,
        companyId: bill.companyId,
        transactionType: 'PAYMENT_REVERSED',
        sourceType: 'PAYMENT',
        sourceId: payment.id,
        amount: payment.amount,
        entryDate: new Date(),
        status: 'REVERSED',
        createdBy: userId,
      },
    });

    return { paymentId, status: 'REVERSED' };
  });
};

const getOutstandingBills = async (organizationId, companyId, { skip, take }) => {
  const where = {
    organizationId,
    paymentStatus: { in: ['PENDING', 'PARTIALLY_PAID'] },
    status: { in: ['APPROVED', 'ISSUED'] },
  };
  if (companyId) where.companyId = companyId;

  const [total, data] = await Promise.all([
    prisma.bill.count({ where }),
    prisma.bill.findMany({
      where,
      skip,
      take,
      orderBy: { dueDate: 'asc' },
      include: {
        client: { select: { id: true, clientName: true, clientCode: true } },
        company: { select: { id: true, companyName: true, companyCode: true } },
        project: { select: { id: true, projectName: true, projectNumber: true } },
        job: { select: { id: true, jobName: true, jobNumber: true } },
      },
    }),
  ]);

  return { total, data: serializeBigInt(data) };
};

module.exports = {
  receivePayment,
  listPayments,
  getPaymentDetails,
  reversePayment,
  getOutstandingBills,
};

