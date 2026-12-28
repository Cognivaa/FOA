const { z } = require('../../utils/validator');

const createTenderSchema = z.object({
  companyId: z.string().uuid(),
  tenderNumber: z.string().min(1).max(50),
  externalRefNumber: z.string().max(100).optional(),
  title: z.string().min(2).max(255),
  department: z.string().max(255).optional(),
  clientId: z.string().uuid().optional(),
  publicationDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  submissionDeadline: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  estimatedValue: z.number().nonnegative().default(0), // in Rupees
  emdAmount: z.number().nonnegative().default(0),
  tenderFee: z.number().nonnegative().default(0),
  technicalProposal: z.record(z.any()).optional(),
  financialProposal: z.record(z.any()).optional(),
});

const updateTenderSchema = createTenderSchema.partial().omit({ companyId: true });

const recordResultSchema = z.object({
  result: z.enum(['WON', 'LOST']),
});

const convertTenderToProjectSchema = z.object({
  projectName: z.string().min(2).max(255).optional(),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  projectManagerId: z.string().uuid().optional(),
  contractAmount: z.number().nonnegative().optional(),
  budgetAmount: z.number().nonnegative().optional(),
});

module.exports = {
  createTenderSchema,
  updateTenderSchema,
  recordResultSchema,
  convertTenderToProjectSchema,
};

