const { z } = require('../../utils/validator');

const createWorkCategorySchema = z.object({
  departmentId: z.string().uuid(),
  name: z.string().min(2).max(255),
  description: z.string().optional(),
});

const updateWorkCategorySchema = createWorkCategorySchema.partial().omit({ departmentId: true });

module.exports = {
  createWorkCategorySchema,
  updateWorkCategorySchema,
};

