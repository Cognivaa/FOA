const { z } = require('../../utils/validator');

const createOfferSchema = z.object({
  candidateName: z.string().min(2).max(255),
  candidateEmail: z.string().email(),
  candidatePhone: z.string().max(20).optional(),
  candidateAddress: z.string().optional(),
  designation: z.string().min(1).max(255),
  departmentId: z.string().uuid().optional(),
  roleIds: z.array(z.string().uuid()).default([]),
  employmentType: z.enum(['FULL_TIME', 'PART_TIME', 'CONTRACT', 'INTERN']).default('FULL_TIME'),
  workLocation: z.string().max(255).optional(),
  employeeCode: z.string().max(50).optional(),
  salaryCtc: z.number().nonnegative().default(0),
  offerDate: z.string(),
  joiningDate: z.string(),
  expiryDate: z.string().optional(),
  termsAndConditions: z.string().optional(),
  formatType: z.string().max(50).default('STANDARD'),
  documentData: z.record().optional(),
  sendImmediately: z.boolean().default(false),
});

const updateOfferSchema = createOfferSchema.partial();

const acceptOfferSchema = z.object({
  defaultPassword: z.string().min(8).optional(),
});

const rejectOfferSchema = z.object({
  reason: z.string().max(500).optional(),
});

const createJoiningLetterSchema = z.object({
  employeeUserId: z.string().uuid(),
  designation: z.string().max(255).optional(),
  departmentId: z.string().uuid().optional(),
  joiningDate: z.string(),
  reportingManager: z.string().max(255).optional(),
  workLocation: z.string().max(255).optional(),
  salaryCtc: z.number().nonnegative().default(0),
  probationMonths: z.number().int().min(0).max(36).default(6),
  termsAndConditions: z.string().optional(),
  formatType: z.string().max(50).default('STANDARD'),
  documentData: z.record().optional(),
  issueImmediately: z.boolean().default(true),
});

const updateJoiningLetterSchema = z.object({
  designation: z.string().max(255).optional(),
  departmentId: z.string().uuid().nullable().optional(),
  joiningDate: z.string().optional(),
  reportingManager: z.string().max(255).optional(),
  workLocation: z.string().max(255).optional(),
  salaryCtc: z.number().nonnegative().optional(),
  probationMonths: z.number().int().min(0).max(36).optional(),
  termsAndConditions: z.string().optional(),
  formatType: z.string().max(50).optional(),
  documentData: z.record().optional(),
});

module.exports = {
  createOfferSchema,
  updateOfferSchema,
  acceptOfferSchema,
  rejectOfferSchema,
  createJoiningLetterSchema,
  updateJoiningLetterSchema,
};
