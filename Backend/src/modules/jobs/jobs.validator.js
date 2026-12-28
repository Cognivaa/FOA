const { z } = require('../../utils/validator');

const createJobSchema = z.object({
  projectId: z.string().uuid(),
  phaseId: z.string().uuid().optional(),
  jobNumber: z.string().min(1).max(50).optional(),
  jobName: z.string().min(2).max(255),
  description: z.string().optional(),
  estimatedCost: z.number().nonnegative().default(0), // in Rupees
  assignedTo: z.array(z.string().uuid()).default([]),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  dueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  progressMode: z.enum(['MANUAL', 'AUTOMATIC', 'HYBRID']).default('HYBRID'),
  billingPolicy: z
    .object({
      mode: z.enum(['MULTIPLE', 'SINGLE_FINAL']).default('MULTIPLE'),
      allowPartialBilling: z.boolean().default(true),
    })
    .default({ mode: 'MULTIPLE', allowPartialBilling: true }),
});

const updateJobSchema = createJobSchema.partial().omit({ projectId: true });

const updateJobStatusSchema = z.object({
  status: z.enum(['OPEN', 'IN_PROGRESS', 'COMPLETED', 'BILLED', 'CANCELLED']),
});

const assignJobEmployeesSchema = z.object({
  userIds: z.array(z.string().uuid()),
});

module.exports = {
  createJobSchema,
  updateJobSchema,
  updateJobStatusSchema,
  assignJobEmployeesSchema,
};


