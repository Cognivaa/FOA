const prisma = require('../config/prisma');

/**
 * Generates the next sequential number for a given scope + scopeId.
 * Uses a Prisma transaction with upsert + atomic increment to avoid race conditions.
 *
 * @param {string} scope      - e.g. 'quotation', 'bill', 'project', 'payment'
 * @param {string} scopeId    - companyId (or organizationId for org-level counters)
 * @param {string} prefix     - e.g. 'QUO', 'INV', 'PRJ'
 * @param {number} [padLength=4] - zero-pad length, e.g. 4 → '0001'
 * @returns {Promise<string>} - e.g. 'QUO-0001'
 */
const generateNumber = async (scope, scopeId, prefix, padLength = 4) => {
  const result = await prisma.$transaction(async (tx) => {
    // Upsert the counter, incrementing atomically
    const counter = await tx.counter.upsert({
      where: { scope_scopeId: { scope, scopeId } },
      update: { value: { increment: 1 } },
      create: { scope, scopeId, value: 1 },
      select: { value: true },
    });
    return counter.value;
  });

  return `${prefix}-${String(result).padStart(padLength, '0')}`;
};

module.exports = { generateNumber };

