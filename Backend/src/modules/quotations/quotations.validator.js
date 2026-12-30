const { z } = require('../../utils/validator');

const quotationItemSchema = z.object({
  description: z.string().min(1).max(500),
  quantity: z.number().positive(),
  unit: z.string().max(50).default('JOB'),
  rate: z.number().nonnegative(), // rate in Rupees from frontend
  discountAmount: z.number().nonnegative().default(0),
  taxRate: z.number().min(0).max(100).default(18),
});

const createQuotationSchema = z.object({
  companyId: z.string().uuid(),
  clientId: z.string().uuid(),
  projectName: z.string().min(2).max(255),
  description: z.string().optional(),
  quotationType: z.enum(['NORMAL', 'TENDERING']).optional(),
  tenderNumber: z.string().max(100).optional().nullable(),
  tenderDepartment: z.string().max(150).optional().nullable(),
  tenderSubmissionDeadline: z.string().max(50).optional().nullable(),
  tenderEmdAmount: z.string().max(100).optional().nullable(),
  documentMeta: z.record(z.any()).optional().nullable(),
  quotationDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  validUntil: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  termsAndConditions: z.string().optional(),
  items: z.array(quotationItemSchema).min(1),
});

const updateQuotationSchema = createQuotationSchema.partial().omit({ companyId: true });

const convertQuotationToProjectSchema = z.object({
  projectName: z.string().min(2).max(255).optional(),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  projectManagerId: z.string().uuid().optional(),
  budgetAmount: z.number().nonnegative().optional(),
});

module.exports = {
  createQuotationSchema,
  updateQuotationSchema,
  convertQuotationToProjectSchema,
};

