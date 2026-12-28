const { z } = require('../../utils/validator');

const createCompanySchema = z.object({
  companyName: z.string().min(2).max(255),
  companyCode: z.string().min(2).max(50).toUpperCase(),
  gstin: z.string().max(20).optional(),
  pan: z.string().max(15).optional(),
  email: z.string().email().optional(),
  phone: z.string().max(20).optional(),
  addressLine: z.string().max(500).optional(),
  city: z.string().max(100).optional(),
  state: z.string().max(100).optional(),
  country: z.string().max(100).optional(),
  postalCode: z.string().max(20).optional(),
  financialYearStart: z.string().max(10).default('04-01'),
  logoUrl: z.string().url().optional(),
  settings: z.object({
    quotationPrefix: z.string().default('QUO'),
    tenderPrefix: z.string().default('TND'),
    projectPrefix: z.string().default('PRJ'),
    billPrefix: z.string().default('INV'),
    receiptPrefix: z.string().default('REC'),
  }).optional(),
});

const updateCompanySchema = createCompanySchema.partial();

const updateCompanySettingsSchema = z.object({
  quotationPrefix: z.string().optional(),
  tenderPrefix: z.string().optional(),
  projectPrefix: z.string().optional(),
  billPrefix: z.string().optional(),
  receiptPrefix: z.string().optional(),
});

const updateCompanyStatusSchema = z.object({
  status: z.enum(['ACTIVE', 'INACTIVE']),
});

module.exports = {
  createCompanySchema,
  updateCompanySchema,
  updateCompanySettingsSchema,
  updateCompanyStatusSchema,
};

