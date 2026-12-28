const { z } = require('../../utils/validator');

const createTaskSchema = z.object({
  workType: z.enum(['PROJECT', 'INTERNAL']).default('PROJECT'),

  // Project fields (required if workType = PROJECT)
  projectId: z.string().uuid().optional(),
  phaseId: z.string().uuid().optional(),
  jobId: z.string().uuid().optional(),

  // Internal office fields (required if workType = INTERNAL)
  companyId: z.string().uuid().optional(),
  departmentId: z.string().uuid().optional(),
  workCategoryId: z.string().uuid().optional(),

  // Task details
  parentTaskId: z.string().uuid().optional(),
  taskLevel: z.enum(['TASK', 'SUBTASK']).default('TASK'),
  title: z.string().min(2).max(500),
  description: z.string().optional(),
  assignedTo: z.array(z.string().uuid()).default([]),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  dueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'URGENT']).default('MEDIUM'),
  progressMode: z.enum(['MANUAL', 'AUTOMATIC', 'HYBRID']).default('HYBRID'),
  estimatedHours: z.number().nonnegative().default(0),
});

const updateTaskSchema = z.object({
  title: z.string().min(2).max(500).optional(),
  description: z.string().optional(),
  assignedTo: z.array(z.string().uuid()).optional(),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  dueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'URGENT']).optional(),
  estimatedHours: z.number().nonnegative().optional(),
  actualHours: z.number().nonnegative().optional(),
});

const updateTaskProgressSchema = z.object({
  progress: z.number().min(0).max(100),
  comment: z.string().optional(),
  attachments: z.array(z.string().uuid()).default([]),
});

const updateTaskStatusSchema = z.object({
  status: z.enum(['OPEN', 'IN_PROGRESS', 'COMPLETED', 'BLOCKED', 'CANCELLED']),
});

const assignEmployeesSchema = z.object({
  userIds: z.array(z.string().uuid()),
});

const addCommentSchema = z.object({
  comment: z.string().min(1),
  attachments: z.array(z.string().uuid()).default([]),
});

module.exports = {
  createTaskSchema,
  updateTaskSchema,
  updateTaskProgressSchema,
  updateTaskStatusSchema,
  assignEmployeesSchema,
  addCommentSchema,
};

