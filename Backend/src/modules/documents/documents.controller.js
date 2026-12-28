const service = require('./documents.service');
const storageService = require('../../services/storage.service');
const { registerDocumentSchema } = require('./documents.validator');
const { success, created, badRequest } = require('../../utils/response');

const getPresignedUpload = async (req, res, next) => {
  try {
    const { fileName, mimeType, companyId } = req.body;
    if (!fileName) {
      return badRequest(res, 'fileName is required');
    }

    const presigned = await storageService.generatePresignedUploadUrl({
      organizationId: req.organization.id,
      companyId: companyId || req.companyId,
      fileName,
      mimeType,
    });

    return success(res, 'Presigned upload URL generated', presigned);
  } catch (err) {
    next(err);
  }
};

const getPresignedDownload = async (req, res, next) => {
  try {
    const doc = await service.getDocument(req.organization.id, req.params.id);
    const presigned = await storageService.generatePresignedDownloadUrl(doc.storageKey);
    return success(res, 'Presigned download URL generated', {
      ...presigned,
      fileName: doc.fileName,
      mimeType: doc.mimeType,
    });
  } catch (err) {
    next(err);
  }
};

const registerDocument = async (req, res, next) => {
  try {
    const data = registerDocumentSchema.parse(req.body);
    const doc = await service.registerDocument(
      req.organization.id,
      req.user.id,
      data
    );
    return created(res, 'Document registered successfully', doc);
  } catch (err) {
    next(err);
  }
};

const getDocument = async (req, res, next) => {
  try {
    const doc = await service.getDocument(req.organization.id, req.params.id);
    return success(res, 'Document retrieved', doc);
  } catch (err) {
    next(err);
  }
};

const deleteDocument = async (req, res, next) => {
  try {
    await service.deleteDocument(req.organization.id, req.params.id);
    return success(res, 'Document deleted successfully');
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getPresignedUpload,
  getPresignedDownload,
  registerDocument,
  getDocument,
  deleteDocument,
};

