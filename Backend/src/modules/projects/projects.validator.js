const { z } = require('../../utils/validator');

const createProjectSchema = z.object({
  companyId: z.string().uuid(),
  projectName: z.string().min(2).max(255),
  clientId: z.string().uuid().optional(),
  description: z.string().optional(),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  contractAmount: z.number().nonnegative().default(0), // Rupees
  budgetAmount: z.number().nonnegative().default(0),
  progressMode: z.enum(['MANUAL', 'AUTOMATIC', 'HYBRID']).default('HYBRID'),
  projectManagerId: z.string().uuid().optional(),
});

const updateProjectSchema = createProjectSchema.partial().omit({ companyId: true });

const updateProjectStatusSchema = z.object({
  status: z.enum(['DRAFT', 'ACTIVE', 'ON_HOLD', 'COMPLETED', 'CANCELLED']),
});

const createPhaseSchema = z.object({
  phaseName: z.string().min(2).max(255),
  sequence: z.number().int().default(1),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  progressMode: z.enum(['MANUAL', 'AUTOMATIC', 'HYBRID']).default('HYBRID'),
});

const updatePhaseSchema = createPhaseSchema.partial();

module.exports = {
  createProjectSchema,
  updateProjectSchema,
  updateProjectStatusSchema,
  createPhaseSchema,
  updatePhaseSchema,
};

