const { z } = require('../../utils/validator');

const createEmployeeSchema = z.object({
  name: z.string().min(2).max(255),
  email: z.string().email(),
  phone: z.string().max(20).optional(),
  password: z.string().min(8).optional(), // Optional, generates temporary default if omitted
  employeeCode: z.string().min(1).max(50),
  designation: z.string().max(255).optional(),
  companyIds: z.array(z.string().uuid()).min(1),
  roleAssignments: z
    .array(
      z.object({
        companyId: z.string().uuid(),
        roleIds: z.array(z.string().uuid()).default([]),
      })
    )
    .optional(),
  departmentId: z.string().uuid().optional(),
});

const updateEmployeeSchema = z.object({
  name: z.string().min(2).max(255).optional(),
  phone: z.string().max(20).optional(),
  designation: z.string().max(255).optional(),
  employeeCode: z.string().max(50).optional(),
  departmentId: z.string().uuid().nullable().optional(),
});

const updateEmployeeStatusSchema = z.object({
  status: z.enum(['ACTIVE', 'INACTIVE', 'SUSPENDED']),
});

const assignCompanySchema = z.object({
  companyId: z.string().uuid(),
  roleIds: z.array(z.string().uuid()).default([]),
  departmentId: z.string().uuid().optional(),
  isDefaultCompany: z.boolean().default(false),
});

const assignRolesSchema = z.object({
  companyId: z.string().uuid(),
  roleIds: z.array(z.string().uuid()),
});

module.exports = {
  createEmployeeSchema,
  updateEmployeeSchema,
  updateEmployeeStatusSchema,
  assignCompanySchema,
  assignRolesSchema,
};

