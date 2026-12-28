const { z } = require('../../utils/validator');

const createRoleSchema = z.object({
  name: z.string().min(2).max(100),
  description: z.string().optional(),
  scope: z.enum(['ORGANIZATION', 'COMPANY']).default('COMPANY'),
  permissionIds: z.array(z.string().uuid()).default([]),
});

const updateRoleSchema = z.object({
  name: z.string().min(2).max(100).optional(),
  description: z.string().optional(),
  status: z.enum(['ACTIVE', 'INACTIVE']).optional(),
});

const configureRolePermissionsSchema = z.object({
  permissionIds: z.array(z.string().uuid()),
});

module.exports = {
  createRoleSchema,
  updateRoleSchema,
  configureRolePermissionsSchema,
};

