const { z } = require('../../utils/validator');

const createTaxConfigSchema = z.object({
  companyId: z.string().uuid().optional(),
  name: z.string().min(2).max(100),
  taxType: z.enum(['GST', 'CGST_SGST', 'IGST', 'OTHER']),
  rate: z.number().min(0).max(100),
  components: z
    .array(
      z.object({
        name: z.string().min(1),
        rate: z.number().min(0).max(100),
      })
    )
    .default([]),
  effectiveFrom: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  effectiveTo: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
});

const updateTaxConfigSchema = createTaxConfigSchema.partial();

module.exports = {
  createTaxConfigSchema,
  updateTaxConfigSchema,
};

