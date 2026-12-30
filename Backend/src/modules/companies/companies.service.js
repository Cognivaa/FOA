const prisma = require('../../config/prisma');
const { invalidateContextPrefix } = require('../../utils/context-cache');

const stripHeavyTemplateAssets = (company) => {
  if (!company || !company.settings || typeof company.settings !== 'object') return company;
  const lightSettings = { ...company.settings };
  for (const key of Object.keys(lightSettings)) {
    if (/(HeaderImage|FooterImage|HeaderParagraphs|FooterParagraphs)$/.test(key)) {
      delete lightSettings[key];
    }
  }
  return { ...company, settings: lightSettings };
};

const listCompanies = async (organizationId, userId, isPlatformAdmin = false) => {
  // If platform admin or org owner, return all companies in the org
  // Otherwise return only companies assigned to the user
  if (isPlatformAdmin) {
    const rows = await prisma.company.findMany({
      where: { organizationId },
      orderBy: { createdAt: 'desc' },
    });
    return rows.map(stripHeavyTemplateAssets);
  }

  // Check if owner
  const org = await prisma.organization.findUnique({
    where: { id: organizationId },
    select: { ownerUserId: true },
  });

  if (org?.ownerUserId === userId) {
    const rows = await prisma.company.findMany({
      where: { organizationId },
      orderBy: { createdAt: 'desc' },
    });
    return rows.map(stripHeavyTemplateAssets);
  }

  const assignments = await prisma.userCompanyAssignment.findMany({
    where: {
      organizationId,
      userId,
      status: 'ACTIVE',
    },
    include: { company: true },
  });

  return assignments.map((a) => stripHeavyTemplateAssets(a.company));
};

const getCompanyDetails = async (organizationId, companyId) => {
  const company = await prisma.company.findFirst({
    where: { id: companyId, organizationId },
    include: {
      _count: {
        select: {
          userCompanyAssignments: true,
          projects: true,
          bills: true,
          clients: true,
          departments: true,
        },
      },
    },
  });

  if (!company) {
    const error = new Error('Company not found');
    error.statusCode = 404;
    throw error;
  }

  return company;
};

const createCompany = async (organizationId, userId, data) => {
  // Check subscription limit on maxCompanies
  const sub = await prisma.subscription.findUnique({
    where: { organizationId },
    include: { plan: true },
  });

  if (sub?.plan?.maxCompanies) {
    const currentCount = await prisma.company.count({ where: { organizationId } });
    if (currentCount >= sub.plan.maxCompanies) {
      const err = new Error(
        `Your current plan allows a maximum of ${sub.plan.maxCompanies} companies. Please upgrade your subscription.`
      );
      err.statusCode = 403;
      err.errorCode = 'COMPANY_LIMIT_REACHED';
      throw err;
    }
  }

  // Check duplicate company code in org
  const existingCode = await prisma.company.findUnique({
    where: {
      organizationId_companyCode: {
        organizationId,
        companyCode: data.companyCode,
      },
    },
  });

  if (existingCode) {
    const err = new Error(`Company code '${data.companyCode}' is already in use`);
    err.statusCode = 409;
    throw err;
  }

  return prisma.$transaction(async (tx) => {
    const company = await tx.company.create({
      data: {
        ...data,
        organizationId,
      },
    });

    // Create default billing configuration for this company
    await tx.billingConfiguration.create({
      data: {
        organizationId,
        companyId: company.id,
      },
    });

    // Find the admin role of this org to assign creator
    const adminRole = await tx.role.findFirst({
      where: { organizationId, isSystemRole: true, name: 'Organization Admin' },
    });

    // Assign creating user to the new company
    await tx.userCompanyAssignment.create({
      data: {
        organizationId,
        companyId: company.id,
        userId,
        roleIds: adminRole ? [adminRole.id] : [],
      },
    });

    return company;
  });
};

const updateCompany = async (organizationId, companyId, data) => {
  const company = await prisma.company.findFirst({
    where: { id: companyId, organizationId },
  });

  if (!company) {
    const error = new Error('Company not found');
    error.statusCode = 404;
    throw error;
  }

  return prisma.company.update({
    where: { id: companyId },
    data,
  });
};

const updateCompanyStatus = async (organizationId, companyId, status) => {
  const company = await prisma.company.findFirst({
    where: { id: companyId, organizationId },
  });

  if (!company) {
    const error = new Error('Company not found');
    error.statusCode = 404;
    throw error;
  }

  const updated = await prisma.company.update({
    where: { id: companyId },
    data: { status },
  });
  invalidateContextPrefix(`company:${organizationId}:${companyId}:`);
  return updated;
};

const storageService = require('../../services/storage.service');
const docxService = require('../../services/docx.service');
const PizZip = require('pizzip');
const Docxtemplater = require('docxtemplater');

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

/**
 * Extract letterhead header and footer images and text paragraphs embedded in a Word (.docx) package
 */
function extractTemplateAssets(buffer) {
  try {
    const zip = new PizZip(buffer);
    function getMediaFor(relsPath) {
      const relsFile = zip.file(relsPath);
      if (!relsFile) return null;
      const relsText = relsFile.asText();
      const match = relsText.match(/Target=\"(media\/[^\"]+)\"/i);
      if (match) {
        const mediaPath = 'word/' + match[1];
        const mediaFile = zip.file(mediaPath);
        if (mediaFile) {
          const ext = mediaPath.split('.').pop().toLowerCase();
          const mime = ext === 'png' ? 'image/png' : ext === 'jpeg' || ext === 'jpg' ? 'image/jpeg' : 'image/png';
          return 'data:' + mime + ';base64,' + Buffer.from(mediaFile.asUint8Array()).toString('base64');
        }
      }
      return null;
    }

    const headerImage =
      getMediaFor('word/_rels/header1.xml.rels') ||
      getMediaFor('word/_rels/header2.xml.rels') ||
      getMediaFor('word/_rels/header3.xml.rels');

    const footerImage =
      getMediaFor('word/_rels/footer1.xml.rels') ||
      getMediaFor('word/_rels/footer2.xml.rels') ||
      getMediaFor('word/_rels/footer3.xml.rels');

    const headerXml =
      (zip.file('word/header1.xml') || zip.file('word/header2.xml') || zip.file('word/header3.xml'))?.asText() || '';
    const footerXml =
      (zip.file('word/footer1.xml') || zip.file('word/footer2.xml') || zip.file('word/footer3.xml'))?.asText() || '';

    const headerParagraphs = parseXmlParagraphs(headerXml);
    const footerParagraphs = parseXmlParagraphs(footerXml);

    return { headerImage, footerImage, headerParagraphs, footerParagraphs };
  } catch (err) {
    return { headerImage: null, footerImage: null, headerParagraphs: [], footerParagraphs: [] };
  }
}

const getCompanySettings = async (organizationId, companyId) => {
  const company = await prisma.company.findFirst({
    where: { id: companyId, organizationId },
    select: {
      id: true,
      companyName: true,
      companyCode: true,
      logoUrl: true,
      gstin: true,
      pan: true,
      email: true,
      phone: true,
      addressLine: true,
      city: true,
      state: true,
      postalCode: true,
      settings: true,
      financialYearStart: true,
    },
  });

  if (!company) {
    const error = new Error('Company not found');
    error.statusCode = 404;
    throw error;
  }

  const s = company.settings || {};
  const hasCustomTemplate = Boolean(s.quotationTemplateKey);
  const hasCustomBillTemplate = Boolean(s.billTemplateKey);
  const hasCustomReceiptTemplate = Boolean(s.receiptTemplateKey);
  const hasCustomOfferTemplate = Boolean(s.offerTemplateKey);
  const hasCustomJoiningTemplate = Boolean(s.joiningTemplateKey);

  let headerImage = s.quotationHeaderImage || null;
  let footerImage = s.quotationFooterImage || null;

  if (hasCustomTemplate && (!headerImage || !footerImage)) {
    try {
      const buffer = await storageService.getFileBuffer(s.quotationTemplateKey);
      if (buffer) {
        const assets = extractTemplateAssets(buffer);
        headerImage = assets.headerImage || headerImage;
        footerImage = assets.footerImage || footerImage;
      }
    } catch {
      // ignore
    }
  }

  let billHeaderImage = s.billHeaderImage || null;
  let billFooterImage = s.billFooterImage || null;
  let billHeaderParagraphs = s.billHeaderParagraphs || null;
  let billFooterParagraphs = s.billFooterParagraphs || null;

  if (hasCustomBillTemplate && (!billHeaderImage || !billFooterImage || !billHeaderParagraphs || !billFooterParagraphs)) {
    try {
      const buffer = await storageService.getFileBuffer(s.billTemplateKey);
      if (buffer) {
        const assets = extractTemplateAssets(buffer);
        billHeaderImage = assets.headerImage || billHeaderImage;
        billFooterImage = assets.footerImage || billFooterImage;
        billHeaderParagraphs = assets.headerParagraphs || billHeaderParagraphs || [];
        billFooterParagraphs = assets.footerParagraphs || billFooterParagraphs || [];
      }
    } catch {
      // ignore
    }
  }

  let receiptHeaderImage = s.receiptHeaderImage || null;
  let receiptFooterImage = s.receiptFooterImage || null;
  let receiptHeaderParagraphs = s.receiptHeaderParagraphs || null;
  let receiptFooterParagraphs = s.receiptFooterParagraphs || null;

  if (hasCustomReceiptTemplate && (!receiptHeaderImage || !receiptFooterImage || !receiptHeaderParagraphs || !receiptFooterParagraphs)) {
    try {
      const buffer = await storageService.getFileBuffer(s.receiptTemplateKey);
      if (buffer) {
        const assets = extractTemplateAssets(buffer);
        receiptHeaderImage = assets.headerImage || receiptHeaderImage;
        receiptFooterImage = assets.footerImage || receiptFooterImage;
        receiptHeaderParagraphs = assets.headerParagraphs || receiptHeaderParagraphs || [];
        receiptFooterParagraphs = assets.footerParagraphs || receiptFooterParagraphs || [];
      }
    } catch {
      // ignore
    }
  }

  let offerHeaderImage = s.offerHeaderImage || null;
  let offerFooterImage = s.offerFooterImage || null;
  if (hasCustomOfferTemplate && (!offerHeaderImage || !offerFooterImage)) {
    try {
      const buffer = await storageService.getFileBuffer(s.offerTemplateKey);
      if (buffer) {
        const assets = extractTemplateAssets(buffer);
        offerHeaderImage = assets.headerImage || offerHeaderImage;
        offerFooterImage = assets.footerImage || offerFooterImage;
      }
    } catch {
      // ignore
    }
  }

  let joiningHeaderImage = s.joiningHeaderImage || null;
  let joiningFooterImage = s.joiningFooterImage || null;
  if (hasCustomJoiningTemplate && (!joiningHeaderImage || !joiningFooterImage)) {
    try {
      const buffer = await storageService.getFileBuffer(s.joiningTemplateKey);
      if (buffer) {
        const assets = extractTemplateAssets(buffer);
        joiningHeaderImage = assets.headerImage || joiningHeaderImage;
        joiningFooterImage = assets.footerImage || joiningFooterImage;
      }
    } catch {
      // ignore
    }
  }

  return {
    ...company,
    hasCustomTemplate,
    templateHeaderImage: headerImage,
    templateFooterImage: footerImage,
    hasCustomBillTemplate,
    billTemplateHeaderImage: billHeaderImage,
    billTemplateFooterImage: billFooterImage,
    billTemplateHeaderParagraphs: billHeaderParagraphs || [],
    billTemplateFooterParagraphs: billFooterParagraphs || [],
    hasCustomReceiptTemplate,
    receiptTemplateHeaderImage: receiptHeaderImage,
    receiptTemplateFooterImage: receiptFooterImage,
    receiptTemplateHeaderParagraphs: receiptHeaderParagraphs || [],
    receiptTemplateFooterParagraphs: receiptFooterParagraphs || [],
    hasCustomOfferTemplate,
    offerTemplateHeaderImage: offerHeaderImage,
    offerTemplateFooterImage: offerFooterImage,
    hasCustomJoiningTemplate,
    joiningTemplateHeaderImage: joiningHeaderImage,
    joiningTemplateFooterImage: joiningFooterImage,
    activeQuotationFormat: {
      isCustom: hasCustomTemplate,
      type: hasCustomTemplate ? 'COMPANY_UPLOADED' : 'SYSTEM_DEFAULT',
      name: hasCustomTemplate
        ? s.quotationTemplateName || 'Custom Company Template.docx'
        : 'FOA System Default Format (.docx)',
      updatedAt: s.quotationTemplateUpdatedAt || null,
      themeColor: s.quotationFormat?.themeColor || (hasCustomTemplate ? '#059669' : '#1d4ed8'),
      title: s.quotationFormat?.title || 'QUOTATION',
      letterheadUrl: s.quotationFormat?.letterheadUrl || company.logoUrl || null,
      headerImage,
      footerImage,
    },
    activeBillFormat: {
      isCustom: hasCustomBillTemplate,
      type: hasCustomBillTemplate ? 'COMPANY_UPLOADED' : 'SYSTEM_DEFAULT',
      name: hasCustomBillTemplate
        ? s.billTemplateName || 'Custom Company Invoice Template.docx'
        : 'FOA System Default Invoice Format (.docx)',
      updatedAt: s.billTemplateUpdatedAt || null,
      headerImage: billHeaderImage,
      footerImage: billFooterImage,
      headerParagraphs: billHeaderParagraphs || [],
      footerParagraphs: billFooterParagraphs || [],
    },
    activeReceiptFormat: {
      isCustom: hasCustomReceiptTemplate,
      type: hasCustomReceiptTemplate ? 'COMPANY_UPLOADED' : 'SYSTEM_DEFAULT',
      name: hasCustomReceiptTemplate
        ? s.receiptTemplateName || 'Custom Payment Receipt Template.docx'
        : 'FOA System Default Receipt Format (.docx)',
      updatedAt: s.receiptTemplateUpdatedAt || null,
      headerImage: receiptHeaderImage,
      footerImage: receiptFooterImage,
      headerParagraphs: receiptHeaderParagraphs || [],
      footerParagraphs: receiptFooterParagraphs || [],
    },
    activeOfferFormat: {
      isCustom: hasCustomOfferTemplate,
      type: hasCustomOfferTemplate ? 'COMPANY_UPLOADED' : 'SYSTEM_DEFAULT',
      name: hasCustomOfferTemplate
        ? s.offerTemplateName || 'Custom Offer Letter Template.docx'
        : 'FOA System Default Offer Format (.docx)',
      updatedAt: s.offerTemplateUpdatedAt || null,
      headerImage: offerHeaderImage,
      footerImage: offerFooterImage,
    },
    activeJoiningFormat: {
      isCustom: hasCustomJoiningTemplate,
      type: hasCustomJoiningTemplate ? 'COMPANY_UPLOADED' : 'SYSTEM_DEFAULT',
      name: hasCustomJoiningTemplate
        ? s.joiningTemplateName || 'Custom Joining Letter Template.docx'
        : 'FOA System Default Joining Format (.docx)',
      updatedAt: s.joiningTemplateUpdatedAt || null,
      headerImage: joiningHeaderImage,
      footerImage: joiningFooterImage,
    },
  };
};

const updateCompanySettings = async (organizationId, companyId, settings) => {
  const company = await prisma.company.findFirst({
    where: { id: companyId, organizationId },
  });

  if (!company) {
    const error = new Error('Company not found');
    error.statusCode = 404;
    throw error;
  }

  const merged = { ...(company.settings || {}), ...settings };

  return prisma.company.update({
    where: { id: companyId },
    data: { settings: merged },
    select: { id: true, settings: true },
  });
};

/**
 * Upload and save a company-specific Word quotation template (.docx)
 */
const saveQuotationTemplate = async (organizationId, companyId, file) => {
  const company = await prisma.company.findFirst({
    where: { id: companyId, organizationId },
  });

  if (!company) {
    const error = new Error('Company not found');
    error.statusCode = 404;
    throw error;
  }

  if (!file || !file.buffer) {
    const error = new Error('No template file provided');
    error.statusCode = 400;
    throw error;
  }

  // Validate that the file is a valid .docx that docxtemplater can parse
  try {
    const zip = new PizZip(file.buffer);
    new Docxtemplater(zip, { paragraphLoop: true, linebreaks: true });
  } catch (parseErr) {
    const error = new Error(
      `Invalid Word (.docx) template file: ${parseErr.message || 'File structure corrupted or not a valid docx'}`
    );
    error.statusCode = 400;
    throw error;
  }

  const existingSettings = company.settings || {};
  if (existingSettings.quotationTemplateKey) {
    await storageService.deleteFile(existingSettings.quotationTemplateKey).catch(() => {});
  }

  const sanitizedOriginal = (file.originalname || 'template.docx').replace(/[^a-zA-Z0-9._-]/g, '_');
  const storageKey = `tenants/${organizationId}/${companyId}/quotation-templates/${Date.now()}-${sanitizedOriginal}`;

  await storageService.saveFileBuffer(
    storageKey,
    file.buffer,
    file.mimetype || 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  );

  const assets = extractTemplateAssets(file.buffer);

  const mergedSettings = {
    ...existingSettings,
    quotationTemplateKey: storageKey,
    quotationTemplateName: file.originalname || 'Custom Template.docx',
    quotationTemplateUpdatedAt: new Date().toISOString(),
    quotationHeaderImage: assets.headerImage || null,
    quotationFooterImage: assets.footerImage || null,
  };

  await prisma.company.update({
    where: { id: companyId },
    data: { settings: mergedSettings },
  });

  return {
    quotationTemplateName: mergedSettings.quotationTemplateName,
    quotationTemplateUpdatedAt: mergedSettings.quotationTemplateUpdatedAt,
    hasCustomTemplate: true,
    templateHeaderImage: assets.headerImage || null,
    templateFooterImage: assets.footerImage || null,
  };
};

/**
 * Retrieve the company's active Word template buffer (or default if none uploaded)
 */
const getQuotationTemplate = async (organizationId, companyId) => {
  const company = await prisma.company.findFirst({
    where: { id: companyId, organizationId },
    select: { id: true, companyName: true, settings: true },
  });

  if (!company) {
    const error = new Error('Company not found');
    error.statusCode = 404;
    throw error;
  }

  const settings = company.settings || {};
  if (settings.quotationTemplateKey) {
    const buffer = await storageService.getFileBuffer(settings.quotationTemplateKey);
    if (buffer) {
      return {
        buffer,
        fileName: settings.quotationTemplateName || 'quotation_template.docx',
        isCustom: true,
      };
    }
  }

  const defaultBuffer = await docxService.getDefaultTemplateBuffer();
  return {
    buffer: defaultBuffer,
    fileName: 'starter_quotation_template.docx',
    isCustom: false,
  };
};

/**
 * Remove custom template for a company, reverting to system default
 */
const deleteQuotationTemplate = async (organizationId, companyId) => {
  const company = await prisma.company.findFirst({
    where: { id: companyId, organizationId },
  });

  if (!company) {
    const error = new Error('Company not found');
    error.statusCode = 404;
    throw error;
  }

  const settings = company.settings || {};
  if (settings.quotationTemplateKey) {
    await storageService.deleteFile(settings.quotationTemplateKey).catch(() => {});
  }

  const {
    quotationTemplateKey,
    quotationTemplateName,
    quotationTemplateUpdatedAt,
    quotationHeaderImage,
    quotationFooterImage,
    ...restSettings
  } = settings;

  await prisma.company.update({
    where: { id: companyId },
    data: { settings: restSettings },
  });

  return { hasCustomTemplate: false };
};

/**
 * Validate and save a custom Word (.docx) invoice / bill template for a company
 */
const saveBillTemplate = async (organizationId, companyId, file) => {
  if (!file || !file.buffer) {
    const error = new Error('No template file uploaded');
    error.statusCode = 400;
    throw error;
  }

  const company = await prisma.company.findFirst({
    where: { id: companyId, organizationId },
  });

  if (!company) {
    const error = new Error('Company not found');
    error.statusCode = 404;
    throw error;
  }

  // Validate that the file is a valid .docx that docxtemplater can parse
  try {
    const zip = new PizZip(file.buffer);
    new Docxtemplater(zip, { paragraphLoop: true, linebreaks: true });
  } catch (parseErr) {
    const error = new Error(
      `Invalid Word (.docx) template file: ${parseErr.message || 'File structure corrupted or not a valid docx'}`
    );
    error.statusCode = 400;
    throw error;
  }

  const existingSettings = company.settings || {};
  if (existingSettings.billTemplateKey) {
    await storageService.deleteFile(existingSettings.billTemplateKey).catch(() => {});
  }

  const sanitizedOriginal = (file.originalname || 'invoice_template.docx').replace(/[^a-zA-Z0-9._-]/g, '_');
  const storageKey = `tenants/${organizationId}/${companyId}/bill-templates/${Date.now()}-${sanitizedOriginal}`;

  await storageService.saveFileBuffer(
    storageKey,
    file.buffer,
    file.mimetype || 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  );

  const assets = extractTemplateAssets(file.buffer);

  const mergedSettings = {
    ...existingSettings,
    billTemplateKey: storageKey,
    billTemplateName: file.originalname || 'Custom Invoice Template.docx',
    billTemplateUpdatedAt: new Date().toISOString(),
    billHeaderImage: assets.headerImage || null,
    billFooterImage: assets.footerImage || null,
    billHeaderParagraphs: assets.headerParagraphs || [],
    billFooterParagraphs: assets.footerParagraphs || [],
  };

  await prisma.company.update({
    where: { id: companyId },
    data: { settings: mergedSettings },
  });

  return {
    billTemplateName: mergedSettings.billTemplateName,
    billTemplateUpdatedAt: mergedSettings.billTemplateUpdatedAt,
    hasCustomBillTemplate: true,
    templateHeaderImage: assets.headerImage || null,
    templateFooterImage: assets.footerImage || null,
    templateHeaderParagraphs: assets.headerParagraphs || [],
    templateFooterParagraphs: assets.footerParagraphs || [],
  };
};

/**
 * Retrieve the company's active Word invoice template buffer (or default bill template if none uploaded)
 */
const getBillTemplate = async (organizationId, companyId) => {
  const company = await prisma.company.findFirst({
    where: { id: companyId, organizationId },
    select: { id: true, companyName: true, settings: true },
  });

  if (!company) {
    const error = new Error('Company not found');
    error.statusCode = 404;
    throw error;
  }

  const settings = company.settings || {};
  if (settings.billTemplateKey) {
    const buffer = await storageService.getFileBuffer(settings.billTemplateKey);
    if (buffer) {
      return {
        buffer,
        fileName: settings.billTemplateName || 'invoice_template.docx',
        isCustom: true,
      };
    }
  }

  const defaultBuffer = await docxService.getDefaultBillTemplateBuffer();
  return {
    buffer: defaultBuffer,
    fileName: 'starter_invoice_template.docx',
    isCustom: false,
  };
};

/**
 * Remove custom bill template for a company, reverting to system default invoice format
 */
const deleteBillTemplate = async (organizationId, companyId) => {
  const company = await prisma.company.findFirst({
    where: { id: companyId, organizationId },
  });

  if (!company) {
    const error = new Error('Company not found');
    error.statusCode = 404;
    throw error;
  }

  const settings = company.settings || {};
  if (settings.billTemplateKey) {
    await storageService.deleteFile(settings.billTemplateKey).catch(() => {});
  }

  const {
    billTemplateKey,
    billTemplateName,
    billTemplateUpdatedAt,
    billHeaderImage,
    billFooterImage,
    ...restSettings
  } = settings;

  await prisma.company.update({
    where: { id: companyId },
    data: { settings: restSettings },
  });

  return { hasCustomBillTemplate: false };
};

/**
 * Upload and save a dedicated Word Payment Receipt template for a company
 */
const saveReceiptTemplate = async (organizationId, companyId, file) => {
  const company = await prisma.company.findFirst({
    where: { id: companyId, organizationId },
  });

  if (!company) {
    const error = new Error('Company not found');
    error.statusCode = 404;
    throw error;
  }

  // Validate that the file is a valid .docx that docxtemplater can parse
  try {
    const zip = new PizZip(file.buffer);
    new Docxtemplater(zip, { paragraphLoop: true, linebreaks: true });
  } catch (parseErr) {
    const error = new Error(
      `Invalid Word (.docx) template file: ${parseErr.message || 'File structure corrupted or not a valid docx'}`
    );
    error.statusCode = 400;
    throw error;
  }

  const existingSettings = company.settings || {};
  if (existingSettings.receiptTemplateKey) {
    await storageService.deleteFile(existingSettings.receiptTemplateKey).catch(() => {});
  }

  const sanitizedOriginal = (file.originalname || 'receipt_template.docx').replace(/[^a-zA-Z0-9._-]/g, '_');
  const storageKey = `tenants/${organizationId}/${companyId}/receipt-templates/${Date.now()}-${sanitizedOriginal}`;

  await storageService.saveFileBuffer(
    storageKey,
    file.buffer,
    file.mimetype || 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  );

  const assets = extractTemplateAssets(file.buffer);

  const mergedSettings = {
    ...existingSettings,
    receiptTemplateKey: storageKey,
    receiptTemplateName: file.originalname || 'Custom Payment Receipt Template.docx',
    receiptTemplateUpdatedAt: new Date().toISOString(),
    receiptHeaderImage: assets.headerImage || null,
    receiptFooterImage: assets.footerImage || null,
    receiptHeaderParagraphs: assets.headerParagraphs || [],
    receiptFooterParagraphs: assets.footerParagraphs || [],
  };

  await prisma.company.update({
    where: { id: companyId },
    data: { settings: mergedSettings },
  });

  return {
    receiptTemplateName: mergedSettings.receiptTemplateName,
    receiptTemplateUpdatedAt: mergedSettings.receiptTemplateUpdatedAt,
    hasCustomReceiptTemplate: true,
    templateHeaderImage: assets.headerImage || null,
    templateFooterImage: assets.footerImage || null,
    templateHeaderParagraphs: assets.headerParagraphs || [],
    templateFooterParagraphs: assets.footerParagraphs || [],
  };
};

/**
 * Retrieve the company's active Word payment receipt template buffer (or default receipt template if none uploaded)
 */
const getReceiptTemplate = async (organizationId, companyId) => {
  const company = await prisma.company.findFirst({
    where: { id: companyId, organizationId },
    select: { id: true, companyName: true, settings: true },
  });

  if (!company) {
    const error = new Error('Company not found');
    error.statusCode = 404;
    throw error;
  }

  const settings = company.settings || {};
  if (settings.receiptTemplateKey) {
    const buffer = await storageService.getFileBuffer(settings.receiptTemplateKey);
    if (buffer) {
      return {
        buffer,
        fileName: settings.receiptTemplateName || 'receipt_template.docx',
        isCustom: true,
      };
    }
  }

  const defaultBuffer = await docxService.getDefaultReceiptTemplateBuffer();
  return {
    buffer: defaultBuffer,
    fileName: 'starter_receipt_template.docx',
    isCustom: false,
  };
};

/**
 * Remove custom receipt template for a company, reverting to system default receipt format
 */
const deleteReceiptTemplate = async (organizationId, companyId) => {
  const company = await prisma.company.findFirst({
    where: { id: companyId, organizationId },
  });

  if (!company) {
    const error = new Error('Company not found');
    error.statusCode = 404;
    throw error;
  }

  const settings = company.settings || {};
  if (settings.receiptTemplateKey) {
    await storageService.deleteFile(settings.receiptTemplateKey).catch(() => {});
  }

  const {
    receiptTemplateKey,
    receiptTemplateName,
    receiptTemplateUpdatedAt,
    receiptHeaderImage,
    receiptFooterImage,
    receiptHeaderParagraphs,
    receiptFooterParagraphs,
    ...restSettings
  } = settings;

  await prisma.company.update({
    where: { id: companyId },
    data: { settings: restSettings },
  });

  return { hasCustomReceiptTemplate: false };
};

// ============================================================
// SHARED HR LETTER TEMPLATE HELPERS (OFFER & JOINING)
// ============================================================

const HR_TEMPLATE_META = {
  offer: {
    prefix: 'offer',
    folder: 'offer-templates',
    defaultFile: 'starter_offer_template.docx',
    defaultDisplay: 'Custom Offer Letter Template.docx',
    flagKey: 'hasCustomOfferTemplate',
    getDefaultBuffer: () => docxService.getDefaultOfferTemplateBuffer(),
  },
  joining: {
    prefix: 'joining',
    folder: 'joining-templates',
    defaultFile: 'starter_joining_template.docx',
    defaultDisplay: 'Custom Joining Letter Template.docx',
    flagKey: 'hasCustomJoiningTemplate',
    getDefaultBuffer: () => docxService.getDefaultJoiningTemplateBuffer(),
  },
};

const saveHrLetterTemplate = async (kind, organizationId, companyId, file) => {
  const meta = HR_TEMPLATE_META[kind];
  if (!file || !file.buffer) {
    const error = new Error('No template file provided');
    error.statusCode = 400;
    throw error;
  }

  const company = await prisma.company.findFirst({
    where: { id: companyId, organizationId },
  });
  if (!company) {
    const error = new Error('Company not found');
    error.statusCode = 404;
    throw error;
  }

  try {
    const zip = new PizZip(file.buffer);
    new Docxtemplater(zip, { paragraphLoop: true, linebreaks: true });
  } catch (parseErr) {
    const error = new Error(
      `Invalid Word (.docx) template file: ${parseErr.message || 'File structure corrupted or not a valid docx'}`
    );
    error.statusCode = 400;
    throw error;
  }

  const keyField = `${meta.prefix}TemplateKey`;
  const nameField = `${meta.prefix}TemplateName`;
  const updatedField = `${meta.prefix}TemplateUpdatedAt`;
  const headerImgField = `${meta.prefix}HeaderImage`;
  const footerImgField = `${meta.prefix}FooterImage`;

  const existingSettings = company.settings || {};
  if (existingSettings[keyField]) {
    await storageService.deleteFile(existingSettings[keyField]).catch(() => {});
  }

  const sanitizedOriginal = (file.originalname || meta.defaultFile).replace(/[^a-zA-Z0-9._-]/g, '_');
  const storageKey = `tenants/${organizationId}/${companyId}/${meta.folder}/${Date.now()}-${sanitizedOriginal}`;

  await storageService.saveFileBuffer(
    storageKey,
    file.buffer,
    file.mimetype || 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  );

  const assets = extractTemplateAssets(file.buffer);

  const mergedSettings = {
    ...existingSettings,
    [keyField]: storageKey,
    [nameField]: file.originalname || meta.defaultDisplay,
    [updatedField]: new Date().toISOString(),
    [headerImgField]: assets.headerImage || null,
    [footerImgField]: assets.footerImage || null,
  };

  await prisma.company.update({
    where: { id: companyId },
    data: { settings: mergedSettings },
  });

  return {
    templateName: mergedSettings[nameField],
    templateUpdatedAt: mergedSettings[updatedField],
    [meta.flagKey]: true,
    templateHeaderImage: assets.headerImage || null,
    templateFooterImage: assets.footerImage || null,
  };
};

const getHrLetterTemplate = async (kind, organizationId, companyId) => {
  const meta = HR_TEMPLATE_META[kind];
  const company = await prisma.company.findFirst({
    where: { id: companyId, organizationId },
    select: { id: true, companyName: true, settings: true },
  });

  if (!company) {
    const error = new Error('Company not found');
    error.statusCode = 404;
    throw error;
  }

  const settings = company.settings || {};
  const keyField = `${meta.prefix}TemplateKey`;
  const nameField = `${meta.prefix}TemplateName`;

  if (settings[keyField]) {
    const buffer = await storageService.getFileBuffer(settings[keyField]);
    if (buffer) {
      return {
        buffer,
        fileName: settings[nameField] || meta.defaultFile,
        isCustom: true,
      };
    }
  }

  const defaultBuffer = await meta.getDefaultBuffer();
  return {
    buffer: defaultBuffer,
    fileName: meta.defaultFile,
    isCustom: false,
  };
};

const deleteHrLetterTemplate = async (kind, organizationId, companyId) => {
  const meta = HR_TEMPLATE_META[kind];
  const company = await prisma.company.findFirst({
    where: { id: companyId, organizationId },
  });
  if (!company) {
    const error = new Error('Company not found');
    error.statusCode = 404;
    throw error;
  }

  const settings = { ...(company.settings || {}) };
  const keyField = `${meta.prefix}TemplateKey`;
  if (settings[keyField]) {
    await storageService.deleteFile(settings[keyField]).catch(() => {});
  }

  delete settings[keyField];
  delete settings[`${meta.prefix}TemplateName`];
  delete settings[`${meta.prefix}TemplateUpdatedAt`];
  delete settings[`${meta.prefix}HeaderImage`];
  delete settings[`${meta.prefix}FooterImage`];

  await prisma.company.update({
    where: { id: companyId },
    data: { settings },
  });

  return { [meta.flagKey]: false };
};

module.exports = {
  listCompanies,
  getCompanyDetails,
  createCompany,
  updateCompany,
  updateCompanyStatus,
  getCompanySettings,
  updateCompanySettings,
  saveQuotationTemplate,
  getQuotationTemplate,
  deleteQuotationTemplate,
  saveBillTemplate,
  getBillTemplate,
  deleteBillTemplate,
  saveReceiptTemplate,
  getReceiptTemplate,
  deleteReceiptTemplate,
  saveHrLetterTemplate,
  getHrLetterTemplate,
  deleteHrLetterTemplate,
};

