const service = require('./bills.service');
const { createBillSchema } = require('./bills.validator');
const pdfService = require('../../services/pdf.service');
const docxService = require('../../services/docx.service');
const storageService = require('../../services/storage.service');
const { success, created, paginated } = require('../../utils/response');
const { getPagination, buildPaginationMeta } = require('../../utils/pagination');
const PizZip = require('pizzip');

function parseXmlParagraphs(xmlString) {
  if (!xmlString) return [];
  const paragraphs = [];
  const pMatches = xmlString.match(/<w:p[\s>][\s\S]*?<\/w:p>/g) || [];
  for (const pXml of pMatches) {
    const jcMatch = pXml.match(/<w:jc\s+w:val=\"([^\"]+)\"/);
    const align = jcMatch ? jcMatch[1] : 'left';
    const rMatches = pXml.match(/<w:r[\s>][\s\S]*?<\/w:r>/g) || [];
    const runs = [];
    for (const rXml of rMatches) {
      const textMatch = rXml.match(/<w:t[^>]*>([\s\S]*?)<\/w:t>/);
      if (!textMatch) continue;
      const text = textMatch[1];
      const isBold = /<w:b[\s\/>]/.test(rXml);
      const colorMatch = rXml.match(/<w:color\s+w:val=\"([^\"]+)\"/);
      const color = colorMatch ? '#' + colorMatch[1] : null;
      const szMatch = rXml.match(/<w:sz\s+w:val=\"([^\"]+)\"/);
      const sz = szMatch ? parseInt(szMatch[1], 10) / 2 : null;
      runs.push({ text, isBold, color, sz });
    }
    if (runs.length > 0) {
      paragraphs.push({ align, runs, fullText: runs.map((r) => r.text).join('') });
    }
  }
  return paragraphs;
}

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

    const headerXml =
      (zip.file('word/header1.xml') || zip.file('word/header2.xml') || zip.file('word/header3.xml'))?.asText() || '';
    const footerXml =
      (zip.file('word/footer1.xml') || zip.file('word/footer2.xml') || zip.file('word/footer3.xml'))?.asText() || '';

    const headerParagraphs = parseXmlParagraphs(headerXml);
    const footerParagraphs = parseXmlParagraphs(footerXml);

    return { headerBuffer, footerBuffer, headerParagraphs, footerParagraphs };
  } catch {
    return { headerBuffer: null, footerBuffer: null, headerParagraphs: [], footerParagraphs: [] };
  }
}

const createBill = async (req, res, next) => {
  try {
    const data = createBillSchema.parse(req.body);
    const bill = await service.createBill(
      req.organization.id,
      req.user.id,
      data
    );
    return created(res, 'Bill created successfully', bill);
  } catch (err) {
    next(err);
  }
};

const listBills = async (req, res, next) => {
  try {
    const { page, limit, skip, take } = getPagination(req.query);
    const { total, data } = await service.listBills(req.organization.id, {
      companyId: req.query.companyId,
      clientId: req.query.clientId,
      projectId: req.query.projectId,
      jobId: req.query.jobId,
      billType: req.query.billType,
      paymentStatus: req.query.paymentStatus,
      status: req.query.status,
      skip,
      take,
    });
    return paginated(res, data, buildPaginationMeta(page, limit, total));
  } catch (err) {
    next(err);
  }
};

const getBill = async (req, res, next) => {
  try {
    const bill = await service.getBillDetails(req.organization.id, req.params.id);
    return success(res, 'Bill details retrieved', bill);
  } catch (err) {
    next(err);
  }
};

const submitBill = async (req, res, next) => {
  try {
    const result = await service.submitBill(req.organization.id, req.params.id);
    return success(res, 'Bill submitted successfully', result);
  } catch (err) {
    next(err);
  }
};

const approveBill = async (req, res, next) => {
  try {
    const result = await service.approveBill(req.organization.id, req.params.id);
    return success(res, 'Bill approved successfully', result);
  } catch (err) {
    next(err);
  }
};

const cancelBill = async (req, res, next) => {
  try {
    const result = await service.cancelBill(req.organization.id, req.params.id);
    return success(res, 'Bill cancelled', result);
  } catch (err) {
    next(err);
  }
};

const getSummary = async (req, res, next) => {
  try {
    const summary = await service.getBillFinancialBreakdown(
      req.organization.id,
      req.params.id
    );
    return success(res, 'Bill financial breakdown', summary);
  } catch (err) {
    next(err);
  }
};

const downloadPDF = async (req, res, next) => {
  try {
    const bill = await service.getBillDetails(req.organization.id, req.params.id);
    let templateAssets = null;
    const templateKey = bill.company?.settings?.billTemplateKey;

    if (templateKey) {
      try {
        const templateBuffer = await storageService.getFileBuffer(templateKey);
        if (templateBuffer) {
          templateAssets = extractTemplateImageBuffers(templateBuffer);
        }
      } catch (storageErr) {
        console.warn('Custom bill template fetch for Bill PDF failed:', storageErr.message);
      }
    }

    // Fallback to persisted settings if buffer parsing returned empty or storage was unreachable
    if ((!templateAssets || (!templateAssets.headerBuffer && (!templateAssets.headerParagraphs || templateAssets.headerParagraphs.length === 0))) && bill.company?.settings) {
      const s = bill.company.settings;
      if (s.billHeaderParagraphs?.length || s.billFooterParagraphs?.length) {
        templateAssets = {
          headerBuffer: null,
          footerBuffer: null,
          headerParagraphs: s.billHeaderParagraphs || [],
          footerParagraphs: s.billFooterParagraphs || [],
        };
      }
    }

    const pdfBuffer = await pdfService.generateBillPDF(bill, templateAssets);
    const safeFilename = `${(bill.billNumber || 'invoice').replace(/[^a-zA-Z0-9_-]/g, '_')}.pdf`;

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${safeFilename}"`);
    return res.send(pdfBuffer);
  } catch (err) {
    next(err);
  }
};

const downloadDocx = async (req, res, next) => {
  try {
    const bill = await service.getBillDetails(req.organization.id, req.params.id);
    let templateBuffer = null;
    const templateKey = bill.company?.settings?.billTemplateKey;

    if (templateKey) {
      try {
        templateBuffer = await storageService.getFileBuffer(templateKey);
      } catch (storageErr) {
        console.warn('Custom bill template fetch for bill docx failed:', storageErr.message);
      }
    }

    const docxBuffer = await docxService.generateBillDocx(bill, templateBuffer);
    const safeFilename = `${(bill.billNumber || 'invoice').replace(/[^a-zA-Z0-9_-]/g, '_')}.docx`;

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
  createBill,
  listBills,
  getBill,
  submitBill,
  approveBill,
  cancelBill,
  getSummary,
  downloadPDF,
  downloadDocx,
};

