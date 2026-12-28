const { z } = require('../../utils/validator');

const approveActionSchema = z.object({
  remarks: z.string().optional(),
});

const rejectActionSchema = z.object({
  remarks: z.string().min(1, 'Remarks are required when rejecting'),
});

const delegateApprovalSchema = z.object({
  newApproverId: z.string().uuid(),
  remarks: z.string().optional(),
});

module.exports = {
  approveActionSchema,
  rejectActionSchema,
  delegateApprovalSchema,
};

