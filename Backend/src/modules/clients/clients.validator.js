const { z } = require('../../utils/validator');

const createClientSchema = z.object({
  companyId: z.string().uuid(),
  clientCode: z.string().min(1).max(50).toUpperCase(),
  clientName: z.string().min(2).max(255),
  contactPerson: z.string().max(255).optional(),
  email: z.string().email().optional(),
  phone: z.string().max(20).optional(),
  gstin: z.string().max(20).optional(),
  billingAddress: z.record(z.any()).optional(),
  shippingAddress: z.record(z.any()).optional(),
  status: z.enum(['ACTIVE', 'INACTIVE', 'SUSPENDED']).optional(),
});

const updateClientSchema = createClientSchema.partial().omit({ companyId: true });

module.exports = {
  createClientSchema,
  updateClientSchema,
};


