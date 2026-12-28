const { z } = require('../../utils/validator');

const updateSettingsSchema = z.object({
  projectOperationsEnabled: z.boolean().optional(),
  internalOperationsEnabled: z.boolean().optional(),
  multiCompanyAssignmentEnabled: z.boolean().optional(),
  quotationApprovalEnabled: z.boolean().optional(),
  tenderApprovalEnabled: z.boolean().optional(),
  billApprovalEnabled: z.boolean().optional(),
  paymentApprovalEnabled: z.boolean().optional(),
  defaultProgressMode: z.enum(['MANUAL', 'AUTOMATIC', 'HYBRID']).optional(),
  defaultTaskProgressWeight: z.number().positive().optional(),
  hybridManualContribution: z.number().min(0).max(1).optional(),
  hybridAutomaticContribution: z.number().min(0).max(1).optional(),
  allowMultipleBillsPerJob: z.boolean().optional(),
  paymentAllocationMethod: z.enum(['INVOICE_LEVEL', 'COMPONENT_WISE']).optional(),
  allowJobWiseBilling: z.boolean().optional(),
  allowDirectCashBilling: z.boolean().optional(),
  taxInclusivePricing: z.boolean().optional(),
  defaultCurrency: z.string().max(10).optional(),
  defaultFinancialYearStart: z.string().max(10).optional(),
  notificationPreferences: z.record(z.any()).optional(),
});

module.exports = {
  updateSettingsSchema,
};

