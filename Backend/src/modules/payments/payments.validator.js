const { z } = require('../../utils/validator');

const receivePaymentSchema = z.object({
  billId: z.string().uuid(),
  paymentDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  amount: z.number().positive(), // in Rupees
  paymentMode: z.enum(['CASH', 'BANK', 'UPI', 'CHEQUE', 'OTHER']),
  transactionReference: z.string().optional(),
  remarks: z.string().optional(),
});

const reversePaymentSchema = z.object({
  remarks: z.string().min(1, 'Reason for reversal is required'),
});

module.exports = {
  receivePaymentSchema,
  reversePaymentSchema,
};

