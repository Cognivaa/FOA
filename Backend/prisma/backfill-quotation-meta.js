/**
 * One-time idempotent backfill script to migrate legacy
 * [QUOTATION_DOC:...] and [TENDER_META:...] prefixes from
 * quotations.description into structured columns.
 *
 * Usage: node prisma/backfill-quotation-meta.js
 */
const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });

const prisma = require('../src/config/prisma');
const { parseLegacyDescription } = require('../src/utils/quotation-meta');

async function backfillQuotationMetadata() {
  const candidates = await prisma.quotation.findMany({
    where: {
      OR: [
        { description: { startsWith: '[QUOTATION_DOC:' } },
        { description: { startsWith: '[TENDER_META:' } },
      ],
    },
    select: {
      id: true,
      quotationNumber: true,
      description: true,
      quotationType: true,
      tenderNumber: true,
      tenderDepartment: true,
      tenderSubmissionDeadline: true,
      tenderEmdAmount: true,
      documentMeta: true,
    },
  });

  let updatedCount = 0;

  for (const q of candidates) {
    const parsed = parseLegacyDescription(q.description);
    if (!parsed.hadLegacyTag) continue;

    await prisma.quotation.update({
      where: { id: q.id },
      data: {
        description: parsed.cleanDescription || null,
        quotationType: parsed.quotationType || q.quotationType || 'NORMAL',
        tenderNumber: q.tenderNumber || parsed.tenderNumber,
        tenderDepartment: q.tenderDepartment || parsed.tenderDepartment,
        tenderSubmissionDeadline: q.tenderSubmissionDeadline || parsed.tenderSubmissionDeadline,
        tenderEmdAmount: q.tenderEmdAmount || parsed.tenderEmdAmount,
        documentMeta: q.documentMeta || parsed.docMeta || undefined,
      },
    });
    updatedCount += 1;
  }

  console.log(`Backfill complete: inspected ${candidates.length} quotations, migrated ${updatedCount}.`);
}

if (require.main === module) {
  backfillQuotationMetadata()
    .catch((err) => {
      console.error('Backfill failed:', err);
      process.exitCode = 1;
    })
    .finally(async () => {
      await prisma.$disconnect();
    });
}

module.exports = { backfillQuotationMetadata };
