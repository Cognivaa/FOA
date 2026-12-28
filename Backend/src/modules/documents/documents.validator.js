const { z } = require('../../utils/validator');

const registerDocumentSchema = z.object({
  companyId: z.string().uuid(),
  fileName: z.string().min(1).max(255),
  storageKey: z.string().min(1).max(500),
  mimeType: z.string().min(1).max(100),
  fileSizeBytes: z.number().int().positive(),
  tenderId: z.string().uuid().optional(),
  documentType: z.string().optional(),
});

module.exports = {
  registerDocumentSchema,
};

