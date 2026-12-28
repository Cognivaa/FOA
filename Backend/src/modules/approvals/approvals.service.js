const prisma = require('../../config/prisma');

const listPendingApprovals = async (organizationId, companyId, { skip, take }) => {
  const where = { organizationId, status: 'PENDING' };
  if (companyId) where.companyId = companyId;

  const [total, data] = await Promise.all([
    prisma.approval.count({ where }),
    prisma.approval.findMany({
      where,
      skip,
      take,
      orderBy: { createdAt: 'desc' },
      include: {
        company: { select: { id: true, companyName: true, companyCode: true } },
      },
    }),
  ]);

  return { total, data };
};

const getApprovalDetails = async (organizationId, approvalId) => {
  const approval = await prisma.approval.findFirst({
    where: { id: approvalId, organizationId },
    include: {
      company: true,
    },
  });

  if (!approval) {
    const err = new Error('Approval request not found');
    err.statusCode = 404;
    throw err;
  }

  // Load module-specific record details
  let recordDetails = null;
  if (approval.module === 'QUOTATION') {
    recordDetails = await prisma.quotation.findUnique({
      where: { id: approval.recordId },
      include: { client: true, items: true },
    });
  } else if (approval.module === 'TENDER') {
    recordDetails = await prisma.tender.findUnique({
      where: { id: approval.recordId },
    });
  } else if (approval.module === 'BILL') {
    recordDetails = await prisma.bill.findUnique({
      where: { id: approval.recordId },
      include: { billItems: true, client: true },
    });
  } else if (approval.module === 'PAYMENT') {
    recordDetails = await prisma.payment.findUnique({
      where: { id: approval.recordId },
      include: { bill: true },
    });
  }

  return { ...approval, recordDetails };
};

const approve = async (organizationId, userId, approvalId, remarks) => {
  const approval = await prisma.approval.findFirst({
    where: { id: approvalId, organizationId },
  });

  if (!approval) {
    const err = new Error('Approval request not found');
    err.statusCode = 404;
    throw err;
  }

  if (approval.status !== 'PENDING') {
    const err = new Error('Approval request is not pending');
    err.statusCode = 400;
    throw err;
  }

  const steps = Array.isArray(approval.approvalSteps) ? approval.approvalSteps : [];
  steps.push({
    level: approval.currentLevel,
    approverId: userId,
    decision: 'APPROVED',
    remarks: remarks || '',
    decidedAt: new Date().toISOString(),
  });

  return prisma.$transaction(async (tx) => {
    // 1. Update approval record
    const updatedApproval = await tx.approval.update({
      where: { id: approvalId },
      data: {
        status: 'APPROVED',
        approvalSteps: steps,
      },
    });

    // 2. Cascade state change to the source record
    if (approval.module === 'QUOTATION') {
      await tx.quotation.update({
        where: { id: approval.recordId },
        data: { status: 'APPROVED', approvalStatus: 'APPROVED' },
      });
    } else if (approval.module === 'BILL') {
      await tx.bill.update({
        where: { id: approval.recordId },
        data: { status: 'APPROVED', approvalStatus: 'APPROVED' },
      });
    } else if (approval.module === 'PAYMENT') {
      const payment = await tx.payment.findUnique({
        where: { id: approval.recordId },
      });
      if (payment) {
        await tx.payment.update({
          where: { id: payment.id },
          data: { status: 'APPROVED' },
        });

        // Update bill's received and outstanding amounts
        const bill = await tx.bill.findUnique({ where: { id: payment.billId } });
        if (bill) {
          const newReceived = bill.totalReceived + payment.amount;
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
        }
      }
    }

    return updatedApproval;
  });
};

const reject = async (organizationId, userId, approvalId, remarks) => {
  const approval = await prisma.approval.findFirst({
    where: { id: approvalId, organizationId },
  });

  if (!approval) {
    const err = new Error('Approval request not found');
    err.statusCode = 404;
    throw err;
  }

  if (approval.status !== 'PENDING') {
    const err = new Error('Approval request is not pending');
    err.statusCode = 400;
    throw err;
  }

  const steps = Array.isArray(approval.approvalSteps) ? approval.approvalSteps : [];
  steps.push({
    level: approval.currentLevel,
    approverId: userId,
    decision: 'REJECTED',
    remarks: remarks || '',
    decidedAt: new Date().toISOString(),
  });

  return prisma.$transaction(async (tx) => {
    const updatedApproval = await tx.approval.update({
      where: { id: approvalId },
      data: {
        status: 'REJECTED',
        approvalSteps: steps,
      },
    });

    if (approval.module === 'QUOTATION') {
      await tx.quotation.update({
        where: { id: approval.recordId },
        data: { status: 'REJECTED', approvalStatus: 'REJECTED' },
      });
    } else if (approval.module === 'BILL') {
      await tx.bill.update({
        where: { id: approval.recordId },
        data: { status: 'DRAFT', approvalStatus: 'REJECTED' },
      });
    } else if (approval.module === 'PAYMENT') {
      await tx.payment.update({
        where: { id: approval.recordId },
        data: { status: 'REVERSED' },
      });
    }

    return updatedApproval;
  });
};

const listApprovalHistory = async (organizationId, companyId, { skip, take }) => {
  const where = {
    organizationId,
    status: { in: ['APPROVED', 'REJECTED', 'CANCELLED'] },
  };
  if (companyId) where.companyId = companyId;

  const [total, data] = await Promise.all([
    prisma.approval.count({ where }),
    prisma.approval.findMany({
      where,
      skip,
      take,
      orderBy: { updatedAt: 'desc' },
      include: {
        company: { select: { id: true, companyName: true, companyCode: true } },
      },
    }),
  ]);

  return { total, data };
};

module.exports = {
  listPendingApprovals,
  getApprovalDetails,
  approve,
  reject,
  listApprovalHistory,
};

