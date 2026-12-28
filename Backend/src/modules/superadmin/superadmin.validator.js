const { z } = require('../../utils/validator');

const createPlanSchema = z.object({
  name: z.string().min(2).max(100),
  description: z.string().optional(),
  price: z.number().nonnegative(),
  currency: z.string().default('INR'),
  maxCompanies: z.number().int().positive().default(1),
  maxEmployees: z.number().int().positive().default(10),
  maxStorageGb: z.number().int().positive().default(5),
  features: z.record(z.any()).default({}),
});

const updatePlanSchema = createPlanSchema.partial();

const updateOrgStatusSchema = z.object({
  status: z.enum(['ACTIVE', 'SUSPENDED', 'INACTIVE']),
});

const assignSubscriptionSchema = z.object({
  planId: z.string().uuid(),
  status: z.enum(['TRIAL', 'ACTIVE', 'EXPIRED', 'CANCELLED']).default('ACTIVE'),
  startDate: z.string().datetime().optional(),
  endDate: z.string().datetime().optional(),
});

module.exports = {
  createPlanSchema,
  updatePlanSchema,
  updateOrgStatusSchema,
  assignSubscriptionSchema,
};

