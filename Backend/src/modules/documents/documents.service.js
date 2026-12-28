const prisma = require('../../config/prisma');

const registerDocument = async (organizationId, userId, data) => {
  return prisma.$transaction(async (tx) => {
    const doc = await tx.document.create({
      data: {
        organizationId,
        companyId: data.companyId,
        fileName: data.fileName,
        storageKey: data.storageKey,
        mimeType: data.mimeType,
        fileSizeBytes: data.fileSizeBytes,
        uploadedBy: userId,
        status: 'ACTIVE',
      },
    });

    // If tenderId provided, link to tender
    if (data.tenderId) {
      await tx.tenderDocument.create({
        data: {
          tenderId: data.tenderId,
          documentId: doc.id,
          documentType: data.documentType || 'ATTACHMENT',
        },
      });
    }

    return doc;
  });
};

const getDocument = async (organizationId, documentId) => {
  const doc = await prisma.document.findFirst({
    where: { id: documentId, organizationId, status: 'ACTIVE' },
    include: {
      uploader: { select: { id: true, name: true, email: true } },
    },
  });

  if (!doc) {
    const err = new Error('Document not found');
    err.statusCode = 404;
    throw err;
  }

  return doc;
};

const deleteDocument = async (organizationId, documentId) => {
  const doc = await prisma.document.findFirst({
    where: { id: documentId, organizationId },
  });

  if (!doc) {
    const err = new Error('Document not found');
    err.statusCode = 404;
    throw err;
  }

  return prisma.document.update({
    where: { id: documentId },
    data: { status: 'DELETED' },
  });
};

module.exports = {
  registerDocument,
  getDocument,
  deleteDocument,
};

