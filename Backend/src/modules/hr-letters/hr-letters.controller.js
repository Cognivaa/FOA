const service = require('./hr-letters.service');
const pdfService = require('../../services/pdf.service');
const docxService = require('../../services/docx.service');
const storageService = require('../../services/storage.service');
const PizZip = require('pizzip');
const {
  createOfferSchema,
  updateOfferSchema,
  acceptOfferSchema,
  rejectOfferSchema,
  createJoiningLetterSchema,
  updateJoiningLetterSchema,
} = require('./hr-letters.validator');
const { success, created, paginated } = require('../../utils/response');
const { getPagination, buildPaginationMeta } = require('../../utils/pagination');

// ============================================================
// OFFER LETTERS (AUTHENTICATED)
// ============================================================

const createOffer = async (req, res, next) => {
  try {
    const data = createOfferSchema.parse(req.body);
    const result = await service.createOfferLetter(
      req.organization.id,
      req.company.id,
      req.user.id,
      data
    );
    return created(res, 'Offer letter created successfully', result);
  } catch (err) {
    next(err);
  }
};

const listOffers = async (req, res, next) => {
  try {
    const { page, limit, skip, take } = getPagination(req.query);
    const { total, data } = await service.listOfferLetters(
      req.organization.id,
      req.company.id,
      {
        skip,
        take,
        status: req.query.status,
        search: req.query.search,
      }
    );
    return paginated(res, data, buildPaginationMeta(page, limit, total));
  } catch (err) {
    next(err);
  }
};

const getOffer = async (req, res, next) => {
  try {
    const offer = await service.getOfferLetterDetails(
      req.organization.id,
      req.company.id,
      req.params.id
    );
    return success(res, 'Offer letter retrieved', offer);
  } catch (err) {
    next(err);
  }
};

const updateOffer = async (req, res, next) => {
  try {
    const data = updateOfferSchema.parse(req.body);
    const offer = await service.updateOfferLetter(
      req.organization.id,
      req.company.id,
      req.params.id,
      data
    );
    return success(res, 'Offer letter updated successfully', offer);
  } catch (err) {
    next(err);
  }
};

const sendOffer = async (req, res, next) => {
  try {
    const offer = await service.sendOfferLetter(
      req.organization.id,
      req.company.id,
      req.params.id
    );
    return success(res, 'Offer letter marked as sent', offer);
  } catch (err) {
    next(err);
  }
};

const cancelOffer = async (req, res, next) => {
  try {
    const offer = await service.cancelOfferLetter(
      req.organization.id,
      req.company.id,
      req.params.id
    );
    return success(res, 'Offer letter cancelled', offer);
  } catch (err) {
    next(err);
  }
};

const acceptOffer = async (req, res, next) => {
  try {
    const data = acceptOfferSchema.parse(req.body || {});
    const result = await service.acceptOfferLetterById(
      req.organization.id,
      req.company.id,
      req.params.id,
      req.user.id,
      data
    );
    return success(res, 'Offer accepted and employee created successfully', result);
  } catch (err) {
    next(err);
  }
};

const rejectOffer = async (req, res, next) => {
  try {
    const { reason } = rejectOfferSchema.parse(req.body || {});
    const offer = await service.rejectOfferLetterById(
      req.organization.id,
      req.company.id,
      req.params.id,
      reason
    );
    return success(res, 'Offer letter marked as rejected', offer);
  } catch (err) {
    next(err);
  }
};

function extractTemplateImageBuffers(docxBuffer) {
  try {
    const zip = new PizZip(docxBuffer);
    const getMediaBuffer = (relsPath) => {
      const relsFile = zip.file(relsPath);
      if (!relsFile) return null;
      const relsText = relsFile.asText();
      const match = relsText.match(/Target="(media\/[^"]+)"/i);
      if (match) {
        const mediaFile = zip.file('word/' + match[1]);
        if (mediaFile) return mediaFile.asNodeBuffer();
      }
      return null;
    };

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

const downloadOfferPDF = async (req, res, next) => {
  try {
    const offer = await service.getOfferLetterDetails(
      req.organization.id,
      req.company.id,
      req.params.id
    );
    let templateAssets = null;
    const templateKey = offer.company?.settings?.offerTemplateKey;
    if (templateKey) {
      try {
        const templateBuffer = await storageService.getFileBuffer(templateKey);
        if (templateBuffer) templateAssets = extractTemplateImageBuffers(templateBuffer);
      } catch (err) {
        console.warn('Custom offer template fetch for PDF failed:', err.message);
      }
    }

    const pdfBuffer = await pdfService.generateOfferLetterPDF(offer, templateAssets);
    const safeFilename = `${(offer.offerNumber || 'offer_letter').replace(/[^a-zA-Z0-9_-]/g, '_')}.pdf`;

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${safeFilename}"`);
    return res.send(pdfBuffer);
  } catch (err) {
    next(err);
  }
};

const downloadOfferDocx = async (req, res, next) => {
  try {
    const offer = await service.getOfferLetterDetails(
      req.organization.id,
      req.company.id,
      req.params.id
    );
    let templateBuffer = null;
    const templateKey = offer.company?.settings?.offerTemplateKey;
    if (templateKey) {
      try {
        templateBuffer = await storageService.getFileBuffer(templateKey);
      } catch (err) {
        console.warn('Custom offer template fetch failed:', err.message);
      }
    }

    const docxBuffer = await docxService.generateOfferDocx(offer, templateBuffer);
    const safeFilename = `${(offer.offerNumber || 'offer_letter').replace(/[^a-zA-Z0-9_-]/g, '_')}.docx`;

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

// ============================================================
// PUBLIC CANDIDATE OFFER ACCEPTANCE
// ============================================================

const getPublicOffer = async (req, res, next) => {
  try {
    const offer = await service.getPublicOfferByToken(req.params.token);
    return success(res, 'Offer letter retrieved', offer);
  } catch (err) {
    next(err);
  }
};

const acceptPublicOffer = async (req, res, next) => {
  try {
    const result = await service.acceptPublicOfferByToken(req.params.token);
    return success(res, 'Offer accepted and employee account created', result);
  } catch (err) {
    next(err);
  }
};

const rejectPublicOffer = async (req, res, next) => {
  try {
    const { reason } = rejectOfferSchema.parse(req.body || {});
    const offer = await service.rejectPublicOfferByToken(req.params.token, reason);
    return success(res, 'Offer declined', offer);
  } catch (err) {
    next(err);
  }
};

// ============================================================
// JOINING LETTERS (AUTHENTICATED)
// ============================================================

const createJoiningLetter = async (req, res, next) => {
  try {
    const data = createJoiningLetterSchema.parse(req.body);
    const result = await service.createJoiningLetter(
      req.organization.id,
      req.company.id,
      req.user.id,
      data
    );
    return created(res, 'Joining letter created successfully', result);
  } catch (err) {
    next(err);
  }
};

const listJoiningLetters = async (req, res, next) => {
  try {
    const { page, limit, skip, take } = getPagination(req.query);
    const { total, data } = await service.listJoiningLetters(
      req.organization.id,
      req.company.id,
      {
        skip,
        take,
        status: req.query.status,
        search: req.query.search,
      }
    );
    return paginated(res, data, buildPaginationMeta(page, limit, total));
  } catch (err) {
    next(err);
  }
};

const getJoiningLetter = async (req, res, next) => {
  try {
    const letter = await service.getJoiningLetterDetails(
      req.organization.id,
      req.company.id,
      req.params.id
    );
    return success(res, 'Joining letter retrieved', letter);
  } catch (err) {
    next(err);
  }
};

const updateJoiningLetter = async (req, res, next) => {
  try {
    const data = updateJoiningLetterSchema.parse(req.body);
    const letter = await service.updateJoiningLetter(
      req.organization.id,
      req.company.id,
      req.params.id,
      data
    );
    return success(res, 'Joining letter updated successfully', letter);
  } catch (err) {
    next(err);
  }
};

const issueJoiningLetter = async (req, res, next) => {
  try {
    const letter = await service.issueJoiningLetter(
      req.organization.id,
      req.company.id,
      req.params.id
    );
    return success(res, 'Joining letter issued', letter);
  } catch (err) {
    next(err);
  }
};

const acknowledgeJoiningLetter = async (req, res, next) => {
  try {
    const letter = await service.acknowledgeJoiningLetter(
      req.organization.id,
      req.company.id,
      req.params.id
    );
    return success(res, 'Joining letter acknowledged', letter);
  } catch (err) {
    next(err);
  }
};

const downloadJoiningLetterPDF = async (req, res, next) => {
  try {
    const letter = await service.getJoiningLetterDetails(
      req.organization.id,
      req.company.id,
      req.params.id
    );
    let templateAssets = null;
    const templateKey = letter.company?.settings?.joiningTemplateKey;
    if (templateKey) {
      try {
        const templateBuffer = await storageService.getFileBuffer(templateKey);
        if (templateBuffer) templateAssets = extractTemplateImageBuffers(templateBuffer);
      } catch (err) {
        console.warn('Custom joining template fetch for PDF failed:', err.message);
      }
    }

    const pdfBuffer = await pdfService.generateJoiningLetterPDF(letter, templateAssets);
    const safeFilename = `${(letter.letterNumber || 'joining_letter').replace(/[^a-zA-Z0-9_-]/g, '_')}.pdf`;

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${safeFilename}"`);
    return res.send(pdfBuffer);
  } catch (err) {
    next(err);
  }
};

const downloadJoiningLetterDocx = async (req, res, next) => {
  try {
    const letter = await service.getJoiningLetterDetails(
      req.organization.id,
      req.company.id,
      req.params.id
    );
    let templateBuffer = null;
    const templateKey = letter.company?.settings?.joiningTemplateKey;
    if (templateKey) {
      try {
        templateBuffer = await storageService.getFileBuffer(templateKey);
      } catch (err) {
        console.warn('Custom joining template fetch failed:', err.message);
      }
    }

    const docxBuffer = await docxService.generateJoiningDocx(letter, templateBuffer);
    const safeFilename = `${(letter.letterNumber || 'joining_letter').replace(/[^a-zA-Z0-9_-]/g, '_')}.docx`;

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
  createOffer,
  listOffers,
  getOffer,
  updateOffer,
  sendOffer,
  cancelOffer,
  acceptOffer,
  rejectOffer,
  downloadOfferPDF,
  downloadOfferDocx,
  getPublicOffer,
  acceptPublicOffer,
  rejectPublicOffer,
  createJoiningLetter,
  listJoiningLetters,
  getJoiningLetter,
  updateJoiningLetter,
  issueJoiningLetter,
  acknowledgeJoiningLetter,
  downloadJoiningLetterPDF,
  downloadJoiningLetterDocx,
};
