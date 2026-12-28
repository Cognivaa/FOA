const { z } = require('../../utils/validator');

const createDepartmentSchema = z.object({
  companyId: z.string().uuid(),
  departmentName: z.string().min(2).max(255),
  departmentCode: z.string().min(2).max(50).toUpperCase(),
  managerId: z.string().uuid().optional(),
});

const updateDepartmentSchema = z.object({
  departmentName: z.string().min(2).max(255).optional(),
  managerId: z.string().uuid().nullable().optional(),
  status: z.enum(['ACTIVE', 'INACTIVE']).optional(),
});

module.exports = {
  createDepartmentSchema,
  updateDepartmentSchema,
};

