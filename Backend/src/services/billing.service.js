const prisma = require('../config/prisma');
const { generateNumber } = require('../utils/counter');
const {
  toPaise,
  calculateTax,
  allocateComponentWise,
  serializeBigInt,
} = require('../utils/money');

/**
 * Validates single-final job billing rule
 */
const validateJobBillingLimit = async (organizationId, jobId) => {
  const job = await prisma.job.findFirst({
    where: { id: jobId, organizationId },
    select: { id: true, billingPolicy: true },
  });

  if (!job) {
    const err = new Error('Job not found');
    err.statusCode = 404;
    throw err;
  }

  const mode = job.billingPolicy?.mode || 'MULTIPLE';

  if (mode === 'SINGLE_FINAL') {
    const existingBill = await prisma.bill.findFirst({
      where: {
        jobId,
        status: { in: ['SUBMITTED', 'APPROVED', 'ISSUED'] },
      },
    });

    if (existingBill) {
      const err = new Error(
        `This job is configured for SINGLE_FINAL billing and already has an active bill (${existingBill.billNumber})`
      );
      err.statusCode = 409;
      err.errorCode = 'SINGLE_FINAL_BILL_EXISTS';
      throw err;
    }
  }
};

/**
 * Calculates bill item breakdown & totals
 */
const calculateBillItems = (rawItems) => {
  let mainAmount = 0n;
  let taxAmount = 0n;

  const items = rawItems.map((item, index) => {
    const ratePaise = toPaise(item.rate);
    const quantity = item.quantity;
    const taxableAmount = BigInt(Math.round(Number(ratePaise) * quantity));
    const itemTax = calculateTax(taxableAmount, item.taxRate);
    const totalAmount = taxableAmount + itemTax;

    mainAmount += taxableAmount;
    taxAmount += itemTax;

    return {
      description: item.description,
      quantity: item.quantity,
      rate: ratePaise,
      taxableAmount,
      taxRate: item.taxRate,
      taxAmount: itemTax,
      totalAmount,
      taxConfigId: item.taxConfigId || null,
      sortOrder: index + 1,
    };
  });

  const totalAmount = mainAmount + taxAmount;

  return { items, mainAmount, taxAmount, totalAmount };
};

module.exports = {
  validateJobBillingLimit,
  calculateBillItems,
};

