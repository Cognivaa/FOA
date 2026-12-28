const { z } = require('../../utils/validator');

const billItemSchema = z.object({
  description: z.string().min(1).max(500),
  quantity: z.number().positive(),
  rate: z.number().nonnegative(), // Rupees
  taxRate: z.number().min(0).max(100).default(18),
  taxConfigId: z.string().uuid().optional(),
});

const createBillSchema = z.object({
  billType: z.enum(['JOB_WISE', 'DIRECT_CASH']),
  companyId: z.string().uuid(),
  clientId: z.string().uuid().optional(),

  // Required if billType = JOB_WISE
  projectId: z.string().uuid().optional(),
  phaseId: z.string().uuid().optional(),
  jobId: z.string().uuid().optional(),

  billDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  dueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  items: z.array(billItemSchema).min(1),
});

const updateBillSchema = z.object({
  billDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  dueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  items: z.array(billItemSchema).optional(),
});

module.exports = {
  createBillSchema,
  updateBillSchema,
};

