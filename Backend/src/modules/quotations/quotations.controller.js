const service = require('./quotations.service');
const pdfService = require('../../services/pdf.service');
const docxService = require('../../services/docx.service');
const storageService = require('../../services/storage.service');
const PizZip = require('pizzip');
const {
  createQuotationSchema,
  updateQuotationSchema,
  convertQuotationToProjectSchema,
} = require('./quotations.validator');
const { success, created, paginated } = require('../../utils/response');
const { getPagination, buildPaginationMeta } = require('../../utils/pagination');

/**
 * Extract raw image buffers from custom Word template package for PDF rendering
 */
function extractTemplateImageBuffers(docxBuffer) {
  try {
    const zip = new PizZip(docxBuffer);
    function getMediaBuffer(relsPath) {
      const relsFile = zip.file(relsPath);
      if (!relsFile) return null;
      const relsText = relsFile.asText();
      const match = relsText.match(/Target=\"(media\/[^\"]+)\"/i);
      if (match) {
        const mediaPath = 'word/' + match[1];
        const mediaFile = zip.file(mediaPath);
        if (mediaFile) return mediaFile.asNodeBuffer();
      }
      return null;
    }

    const headerBuffer =
      getMediaBuffer('word/_rels/header1.xml.rels') ||
      getMediaBuffer('word/_rels/header2.xml.rels') ||
      getMediaBuffer('word/_rels/header3.xml.rels');

    const footerBuffer =
      getMediaBuffer('word/_rels/footer1.xml.rels') ||
      getMediaBuffer('word/_rels/footer2.xml.rels') ||
      getMediaBuffer('word/_rels/footer3.xml.rels');

    return { headerBuffer, footerBuffer };
  } catch {
    return { headerBuffer: null, footerBuffer: null };
  }
}

const createQuotation = async (req, res, next) => {
  try {
    const data = createQuotationSchema.parse(req.body);
    const result = await service.createQuotation(
      req.organization.id,
      req.user.id,
      data
    );
    return created(res, 'Quotation created successfully', result);
  } catch (err) {
    next(err);
  }
};

const listQuotations = async (req, res, next) => {
  try {
    const { page, limit, skip, take } = getPagination(req.query);
    const { total, data } = await service.listQuotations(req.organization.id, {
      companyId: req.query.companyId,
      status: req.query.status,
      quotationType: req.query.quotationType,
      search: req.query.search,
      skip,
      take,
    });
    return paginated(res, data, buildPaginationMeta(page, limit, total));
  } catch (err) {
    next(err);
  }
};

const getQuotation = async (req, res, next) => {
  try {
    const quotation = await service.getQuotationDetails(
      req.organization.id,
      req.params.id
    );
    return success(res, 'Quotation details retrieved', quotation);
  } catch (err) {
    next(err);
  }
};

const updateQuotation = async (req, res, next) => {
  try {
    const data = updateQuotationSchema.parse(req.body);
    const updated = await service.updateQuotation(
      req.organization.id,
      req.params.id,
      data
    );
    return success(res, 'Quotation updated successfully', updated);
  } catch (err) {
    next(err);
  }
};

const deleteQuotation = async (req, res, next) => {
  try {
    await service.deleteQuotation(req.organization.id, req.params.id);
    return success(res, 'Draft quotation deleted successfully');
  } catch (err) {
    next(err);
  }
};

const submitQuotation = async (req, res, next) => {
  try {
    const result = await service.submitQuotation(req.organization.id, req.params.id);
    return success(res, 'Quotation submitted successfully', result);
  } catch (err) {
    next(err);
  }
};

const approveQuotation = async (req, res, next) => {
  try {
    const result = await service.approveQuotation(req.organization.id, req.params.id);
    return success(res, 'Quotation approved successfully', result);
  } catch (err) {
    next(err);
  }
};

const rejectQuotation = async (req, res, next) => {
  try {
    const result = await service.rejectQuotation(req.organization.id, req.params.id);
    return success(res, 'Quotation rejected', result);
  } catch (err) {
    next(err);
  }
};

const sendQuotation = async (req, res, next) => {
  try {
    const result = await service.markQuotationSent(req.organization.id, req.params.id);
    return success(res, 'Quotation marked as sent', result);
  } catch (err) {
    next(err);
  }
};

const convertToProject = async (req, res, next) => {
  try {
    const data = convertQuotationToProjectSchema.parse(req.body);
    const project = await service.convertToProject(
      req.organization.id,
      req.params.id,
      data
    );
    return created(res, 'Quotation converted to project successfully', project);
  } catch (err) {
    next(err);
  }
};

const getSummaryReport = async (req, res, next) => {
  try {
    const summary = await service.getQuotationSummaryReport(
      req.organization.id,
      req.query.companyId
    );
    return success(res, 'Quotation summary report', summary);
  } catch (err) {
    next(err);
  }
};

const downloadPDF = async (req, res, next) => {
  try {
    const quotation = await service.getQuotationDetails(req.organization.id, req.params.id);
    let templateAssets = null;
    const templateKey = quotation.company?.settings?.quotationTemplateKey;

    if (templateKey) {
      try {
        const templateBuffer = await storageService.getFileBuffer(templateKey);
        if (templateBuffer) {
          templateAssets = extractTemplateImageBuffers(templateBuffer);
        }
      } catch (storageErr) {
        console.warn('Custom template fetch for PDF failed:', storageErr.message);
      }
    }

    const pdfBuffer = await pdfService.generateQuotationPDF(quotation, templateAssets);
    const safeFilename = `${(quotation.quotationNumber || 'quotation').replace(/[^a-zA-Z0-9_-]/g, '_')}.pdf`;

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${safeFilename}"`);
    return res.send(pdfBuffer);
  } catch (err) {
    next(err);
  }
};

const downloadDocx = async (req, res, next) => {
  try {
    const quotation = await service.getQuotationDetails(req.organization.id, req.params.id);
    let templateBuffer = null;
    const templateKey = quotation.company?.settings?.quotationTemplateKey;

    if (templateKey) {
      try {
        templateBuffer = await storageService.getFileBuffer(templateKey);
      } catch (storageErr) {
        console.warn('Custom template fetch failed, falling back to default:', storageErr.message);
      }
    }

    const docxBuffer = await docxService.generateQuotationDocx(quotation, templateBuffer);
    const safeFilename = `${(quotation.quotationNumber || 'quotation').replace(/[^a-zA-Z0-9_-]/g, '_')}.docx`;

    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    );
    res.setHeader('Content-Disposition', `attachment; filename="${safeFilename}"`);
    return res.send(docxBuffer);
  } catch (err) {
    next(err);
  }
};

module.exports = {
  createQuotation,
  listQuotations,
  getQuotation,
  updateQuotation,
  deleteQuotation,
  submitQuotation,
  approveQuotation,
  rejectQuotation,
  sendQuotation,
  convertToProject,
  getSummaryReport,
  downloadPDF,
  downloadDocx,
};

