const prisma = require('../../config/prisma');
const { serializeBigInt } = require('../../utils/money');

const getOverviewStats = async (organizationId, companyId) => {
  const where = { organizationId };
  if (companyId) where.companyId = companyId;

  const [
    activeProjects,
    pendingQuotations,
    wonTenders,
    openTasks,
    billsAgg,
  ] = await Promise.all([
    prisma.project.count({ where: { ...where, status: 'ACTIVE' } }),
    prisma.quotation.count({ where: { ...where, status: 'SUBMITTED' } }),
    prisma.tender.count({ where: { ...where, result: 'WON' } }),
    prisma.task.count({ where: { ...where, status: { in: ['OPEN', 'IN_PROGRESS'] } } }),
    prisma.bill.aggregate({
      where: { ...where, status: { not: 'CANCELLED' } },
      _sum: {
        totalAmount: true,
        totalReceived: true,
        outstandingAmount: true,
      },
    }),
  ]);

  return serializeBigInt({
    activeProjects,
    pendingQuotations,
    wonTenders,
    openTasks,
    finance: {
      totalBilled: billsAgg._sum.totalAmount || 0n,
      totalReceived: billsAgg._sum.totalReceived || 0n,
      totalOutstanding: billsAgg._sum.outstandingAmount || 0n,
    },
  });
};

const getProjectStats = async (organizationId, companyId) => {
  const where = { organizationId };
  if (companyId) where.companyId = companyId;

  const [draft, active, onHold, completed, cancelled] = await Promise.all([
    prisma.project.count({ where: { ...where, status: 'DRAFT' } }),
    prisma.project.count({ where: { ...where, status: 'ACTIVE' } }),
    prisma.project.count({ where: { ...where, status: 'ON_HOLD' } }),
    prisma.project.count({ where: { ...where, status: 'COMPLETED' } }),
    prisma.project.count({ where: { ...where, status: 'CANCELLED' } }),
  ]);

  return { draft, active, onHold, completed, cancelled };
};

const getFinanceSummary = async (organizationId, companyId) => {
  const where = { organizationId, status: { not: 'CANCELLED' } };
  if (companyId) where.companyId = companyId;

  const [billTotals, paymentCount] = await Promise.all([
    prisma.bill.aggregate({
      where,
      _sum: {
        totalAmount: true,
        mainAmount: true,
        taxAmount: true,
        totalReceived: true,
        outstandingAmount: true,
      },
      _count: { id: true },
    }),
    prisma.payment.count({
      where: { organizationId, ...(companyId ? { companyId } : {}), status: 'APPROVED' },
    }),
  ]);

  return serializeBigInt({
    totalBilled: billTotals._sum.totalAmount || 0n,
    totalMain: billTotals._sum.mainAmount || 0n,
    totalTax: billTotals._sum.taxAmount || 0n,
    totalReceived: billTotals._sum.totalReceived || 0n,
    totalOutstanding: billTotals._sum.outstandingAmount || 0n,
    totalBills: billTotals._count.id,
    approvedPaymentsCount: paymentCount,
  });
};

const getEmployeeWorkload = async (organizationId, companyId) => {
  const where = { organizationId, status: 'ACTIVE' };

  const members = await prisma.membership.findMany({
    where,
    include: {
      user: {
        select: {
          id: true,
          name: true,
          email: true,
        },
      },
    },
  });

  const workload = await Promise.all(
    members.map(async (m) => {
      const activeTasks = await prisma.task.count({
        where: {
          organizationId,
          ...(companyId ? { companyId } : {}),
          assignedTo: { has: m.userId },
          status: { in: ['OPEN', 'IN_PROGRESS'] },
        },
      });

      return {
        userId: m.userId,
        name: m.user.name,
        email: m.user.email,
        employeeCode: m.employeeCode,
        designation: m.designation,
        activeTasksCount: activeTasks,
      };
    })
  );

  return workload;
};

// ============================================================
// Filtered Reports
// ============================================================

const getBillingReport = async (organizationId, { companyId, fromDate, toDate, status, skip, take }) => {
  const where = { organizationId };
  if (companyId) where.companyId = companyId;
  if (status) where.paymentStatus = status;
  if (fromDate || toDate) {
    where.billDate = {};
    if (fromDate) where.billDate.gte = new Date(fromDate);
    if (toDate) where.billDate.lte = new Date(toDate);
  }

  const [total, data] = await Promise.all([
    prisma.bill.count({ where }),
    prisma.bill.findMany({
      where,
      skip,
      take,
      orderBy: { billDate: 'desc' },
      include: {
        client: { select: { id: true, clientName: true, clientCode: true } },
        company: { select: { id: true, companyName: true, companyCode: true } },
      },
    }),
  ]);

  return { total, data: serializeBigInt(data) };
};

const getPaymentsReport = async (organizationId, { companyId, fromDate, toDate, skip, take }) => {
  const where = { organizationId, status: 'APPROVED' };
  if (companyId) where.companyId = companyId;
  if (fromDate || toDate) {
    where.paymentDate = {};
    if (fromDate) where.paymentDate.gte = new Date(fromDate);
    if (toDate) where.paymentDate.lte = new Date(toDate);
  }

  const [total, data] = await Promise.all([
    prisma.payment.count({ where }),
    prisma.payment.findMany({
      where,
      skip,
      take,
      orderBy: { paymentDate: 'desc' },
      include: {
        bill: { select: { id: true, billNumber: true, totalAmount: true } },
        receiver: { select: { id: true, name: true, email: true } },
      },
    }),
  ]);

  return { total, data: serializeBigInt(data) };
};

const getTaxReport = async (organizationId, { companyId, fromDate, toDate }) => {
  const where = { organizationId, status: { not: 'CANCELLED' } };
  if (companyId) where.companyId = companyId;
  if (fromDate || toDate) {
    where.billDate = {};
    if (fromDate) where.billDate.gte = new Date(fromDate);
    if (toDate) where.billDate.lte = new Date(toDate);
  }

  const bills = await prisma.bill.findMany({
    where,
    include: {
      billItems: { include: { taxConfig: true } },
    },
  });

  let totalTaxable = 0n;
  let totalTax = 0n;

  for (const b of bills) {
    totalTaxable += b.mainAmount;
    totalTax += b.taxAmount;
  }

  return serializeBigInt({
    billsCount: bills.length,
    totalTaxableAmount: totalTaxable,
    totalTaxAmount: totalTax,
  });
};

const getProjectProgressReport = async (organizationId, { companyId, skip, take }) => {
  const where = { organizationId };
  if (companyId) where.companyId = companyId;

  const [total, data] = await Promise.all([
    prisma.project.count({ where }),
    prisma.project.findMany({
      where,
      skip,
      take,
      orderBy: { finalProgress: 'desc' },
      select: {
        id: true,
        projectNumber: true,
        projectName: true,
        progressMode: true,
        manualProgress: true,
        calculatedProgress: true,
        finalProgress: true,
        status: true,
        startDate: true,
        endDate: true,
      },
    }),
  ]);

  return { total, data };
};

module.exports = {
  getOverviewStats,
  getProjectStats,
  getFinanceSummary,
  getEmployeeWorkload,
  getBillingReport,
  getPaymentsReport,
  getTaxReport,
  getProjectProgressReport,
};

