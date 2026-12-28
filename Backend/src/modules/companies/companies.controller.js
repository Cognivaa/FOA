const service = require('./companies.service');
const {
  createCompanySchema,
  updateCompanySchema,
  updateCompanySettingsSchema,
  updateCompanyStatusSchema,
} = require('./companies.validator');
const { success, created } = require('../../utils/response');

const listCompanies = async (req, res, next) => {
  try {
    const companies = await service.listCompanies(
      req.organization.id,
      req.user.id,
      req.user.isPlatformAdmin
    );
    return success(res, 'Companies retrieved', companies);
  } catch (err) {
    next(err);
  }
};

const getCompany = async (req, res, next) => {
  try {
    const company = await service.getCompanyDetails(
      req.organization.id,
      req.params.id
    );
    return success(res, 'Company details retrieved', company);
  } catch (err) {
    next(err);
  }
};

const createCompany = async (req, res, next) => {
  try {
    const data = createCompanySchema.parse(req.body);
    const company = await service.createCompany(
      req.organization.id,
      req.user.id,
      data
    );
    return created(res, 'Company created successfully', company);
  } catch (err) {
    next(err);
  }
};

const updateCompany = async (req, res, next) => {
  try {
    const data = updateCompanySchema.parse(req.body);
    const updated = await service.updateCompany(
      req.organization.id,
      req.params.id,
      data
    );
    return success(res, 'Company updated successfully', updated);
  } catch (err) {
    next(err);
  }
};

const updateCompanyStatus = async (req, res, next) => {
  try {
    const { status } = updateCompanyStatusSchema.parse(req.body);
    const updated = await service.updateCompanyStatus(
      req.organization.id,
      req.params.id,
      status
    );
    return success(res, 'Company status updated', updated);
  } catch (err) {
    next(err);
  }
};

const getCompanySettings = async (req, res, next) => {
  try {
    const settings = await service.getCompanySettings(
      req.organization.id,
      req.params.id
    );
    return success(res, 'Company settings retrieved', settings);
  } catch (err) {
    next(err);
  }
};

const updateCompanySettings = async (req, res, next) => {
  try {
    const data = updateCompanySettingsSchema.parse(req.body);
    const updated = await service.updateCompanySettings(
      req.organization.id,
      req.params.id,
      data
    );
    return success(res, 'Company settings updated', updated);
  } catch (err) {
    next(err);
  }
};

const docxService = require('../../services/docx.service');

const uploadQuotationTemplate = async (req, res, next) => {
  try {
    const result = await service.saveQuotationTemplate(
      req.organization.id,
      req.params.id,
      req.file
    );
    return success(res, 'Quotation Word template uploaded successfully', result);
  } catch (err) {
    next(err);
  }
};

const downloadQuotationTemplate = async (req, res, next) => {
  try {
    const { buffer, fileName } = await service.getQuotationTemplate(
      req.organization.id,
      req.params.id
    );
    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    );
    res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
    return res.send(buffer);
  } catch (err) {
    next(err);
  }
};

const previewQuotationTemplate = async (req, res, next) => {
  try {
    const { buffer, isCustom } = await service.getQuotationTemplate(
      req.organization.id,
      req.params.id
    );
    const company = await service.getCompanyDetails(req.organization.id, req.params.id);

    const mockQuotation = {
      quotationNumber: 'PREVIEW-001',
      projectName: 'Sample Client Project - ERP Solution',
      description: 'Full deployment, customized modules, and training',
      quotationDate: new Date().toISOString(),
      validUntil: new Date(Date.now() + 30 * 86400000).toISOString(),
      subtotal: 7500000,
      taxTotal: 1350000,
      discountTotal: 0,
      grandTotal: 8850000,
      termsAndConditions:
        '1. Valid for 30 days.\n2. 50% advance, 50% upon completion.\n3. Applicable taxes 18% GST.',
      company,
      client: {
        clientName: 'Sample Client Corp Ltd',
        clientCode: 'SAMP-01',
        gstin: '29ABCDE1234F1Z5',
        email: 'billing@sampleclient.com',
        phone: '+91 9876543210',
        addressLine: '456 Business Park, Suite 101',
        city: 'Bangalore',
        state: 'Karnataka',
        postalCode: '560001',
      },
      items: [
        {
          description: 'Enterprise ERP License & Core Setup',
          quantity: 1,
          unit: 'JOB',
          rate: 5000000,
          taxRate: 18,
          taxAmount: 900000,
          totalAmount: 5900000,
        },
        {
          description: 'Cloud Infrastructure & Managed Deployment',
          quantity: 1,
          unit: 'JOB',
          rate: 2500000,
          taxRate: 18,
          taxAmount: 450000,
          totalAmount: 2950000,
        },
      ],
    };

    const docxBuffer = await docxService.generateQuotationDocx(mockQuotation, buffer);
    const prefix = isCustom ? 'company_custom_preview' : 'default_format_preview';

    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    );
    res.setHeader('Content-Disposition', `attachment; filename="${prefix}.docx"`);
    return res.send(docxBuffer);
  } catch (err) {
    next(err);
  }
};

const downloadSampleTemplate = async (req, res, next) => {
  try {
    const buffer = await docxService.getDefaultTemplateBuffer();
    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    );
    res.setHeader(
      'Content-Disposition',
      'attachment; filename="starter_quotation_template.docx"'
    );
    return res.send(buffer);
  } catch (err) {
    next(err);
  }
};

const deleteQuotationTemplate = async (req, res, next) => {
  try {
    const result = await service.deleteQuotationTemplate(
      req.organization.id,
      req.params.id
    );
    return success(res, 'Quotation template reverted to default', result);
  } catch (err) {
    next(err);
  }
};

const uploadBillTemplate = async (req, res, next) => {
  try {
    const result = await service.saveBillTemplate(
      req.organization.id,
      req.params.id,
      req.file
    );
    return success(res, 'Invoice Word template uploaded successfully', result);
  } catch (err) {
    next(err);
  }
};

const downloadBillTemplate = async (req, res, next) => {
  try {
    const { buffer, fileName } = await service.getBillTemplate(
      req.organization.id,
      req.params.id
    );
    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    );
    res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
    return res.send(buffer);
  } catch (err) {
    next(err);
  }
};

const previewBillTemplate = async (req, res, next) => {
  try {
    const { buffer, isCustom } = await service.getBillTemplate(
      req.organization.id,
      req.params.id
    );
    const company = await service.getCompanyDetails(req.organization.id, req.params.id);

    const mockBill = {
      billNumber: 'INV-PREVIEW-001',
      billType: 'JOB_WISE',
      projectName: 'Metro Infrastructure Work - Phase 2',
      jobName: 'Structural Testing & Inspection',
      billDate: new Date().toISOString(),
      dueDate: new Date(Date.now() + 15 * 86400000).toISOString(),
      mainAmount: 5000000,
      taxAmount: 900000,
      totalAmount: 5900000,
      totalReceived: 2000000,
      outstandingAmount: 3900000,
      paymentStatus: 'PARTIALLY_PAID',
      status: 'ISSUED',
      company,
      client: {
        clientName: 'Sample Corporate Client Ltd',
        clientCode: 'CLI-882',
        gstin: '27AABCS1429B1Z1',
        email: 'accounts@sampleclient.com',
        phone: '+91 9876543210',
        addressLine: 'Plot 12, Industrial Area, Sector 5',
        city: 'Mumbai',
        state: 'Maharashtra',
        postalCode: '400001',
      },
      billItems: [
        {
          description: 'Milestone 1: Structural Scan & Inspection',
          quantity: 1,
          rate: 3500000,
          taxRate: 18,
          taxAmount: 630000,
          totalAmount: 4130000,
        },
        {
          description: 'Technical Verification & Compliance Certification',
          quantity: 1,
          rate: 1500000,
          taxRate: 18,
          taxAmount: 270000,
          totalAmount: 1770000,
        },
      ],
    };

    const docxBuffer = await docxService.generateBillDocx(mockBill, buffer);
    const prefix = isCustom ? 'company_invoice_custom_preview' : 'default_invoice_preview';

    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    );
    res.setHeader('Content-Disposition', `attachment; filename="${prefix}.docx"`);
    return res.send(docxBuffer);
  } catch (err) {
    next(err);
  }
};

const downloadSampleBillTemplate = async (req, res, next) => {
  try {
    const buffer = await docxService.getDefaultBillTemplateBuffer();
    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    );
    res.setHeader(
      'Content-Disposition',
      'attachment; filename="starter_invoice_template.docx"'
    );
    return res.send(buffer);
  } catch (err) {
    next(err);
  }
};

const deleteBillTemplate = async (req, res, next) => {
  try {
    const result = await service.deleteBillTemplate(
      req.organization.id,
      req.params.id
    );
    return success(res, 'Invoice template reverted to default format', result);
  } catch (err) {
    next(err);
  }
};

const uploadReceiptTemplate = async (req, res, next) => {
  try {
    const result = await service.saveReceiptTemplate(
      req.organization.id,
      req.params.id,
      req.file
    );
    return success(res, 'Receipt Word template uploaded successfully', result);
  } catch (err) {
    next(err);
  }
};

const downloadReceiptTemplate = async (req, res, next) => {
  try {
    const { buffer, fileName } = await service.getReceiptTemplate(
      req.organization.id,
      req.params.id
    );
    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    );
    res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
    return res.send(buffer);
  } catch (err) {
    next(err);
  }
};

const previewReceiptTemplate = async (req, res, next) => {
  try {
    const { buffer, isCustom } = await service.getReceiptTemplate(
      req.organization.id,
      req.params.id
    );
    const company = await service.getCompanyDetails(req.organization.id, req.params.id);

    const mockPayment = {
      receiptNumber: 'RCP-PREVIEW-001',
      paymentNumber: 'RCP-PREVIEW-001',
      paymentDate: new Date().toISOString(),
      amount: 2000000,
      paymentMode: 'BANK_TRANSFER',
      referenceNumber: 'UTR-9988776655',
      notes: 'Part payment towards milestone completion',
      status: 'RECORDED',
      company,
      client: {
        clientName: 'Sample Corporate Client Ltd',
        clientCode: 'CLI-882',
        gstin: '27AABCS1429B1Z1',
        email: 'accounts@sampleclient.com',
        phone: '+91 9876543210',
        addressLine: 'Plot 12, Industrial Area, Sector 5',
        city: 'Mumbai',
        state: 'Maharashtra',
        postalCode: '400001',
      },
      bill: {
        billNumber: 'INV-2026-0001',
        billType: 'JOB_WISE',
        projectName: 'Metro Infrastructure Work - Phase 2',
        jobName: 'Structural Testing & Inspection',
        billDate: new Date().toISOString(),
        totalAmount: 5900000,
        mainAmount: 5000000,
        taxAmount: 900000,
        totalReceived: 2000000,
        outstandingAmount: 3900000,
        paymentStatus: 'PARTIALLY_PAID',
      },
    };

    const docxBuffer = await docxService.generatePaymentDocx(mockPayment, buffer);
    const prefix = isCustom ? 'company_receipt_custom_preview' : 'default_receipt_preview';

    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    );
    res.setHeader('Content-Disposition', `attachment; filename="${prefix}.docx"`);
    return res.send(docxBuffer);
  } catch (err) {
    next(err);
  }
};

const downloadSampleReceiptTemplate = async (req, res, next) => {
  try {
    const buffer = await docxService.getDefaultReceiptTemplateBuffer();
    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    );
    res.setHeader(
      'Content-Disposition',
      'attachment; filename="starter_receipt_template.docx"'
    );
    return res.send(buffer);
  } catch (err) {
    next(err);
  }
};

const deleteReceiptTemplate = async (req, res, next) => {
  try {
    const result = await service.deleteReceiptTemplate(
      req.organization.id,
      req.params.id
    );
    return success(res, 'Receipt template reverted to default format', result);
  } catch (err) {
    next(err);
  }
};

const makeHrTemplateHandlers = (kind) => {
  const isOffer = kind === 'offer';
  const label = isOffer ? 'Offer letter' : 'Joining letter';

  const upload = async (req, res, next) => {
    try {
      const result = await service.saveHrLetterTemplate(
        kind,
        req.organization.id,
        req.params.id,
        req.file
      );
      return success(res, `${label} Word template uploaded successfully`, result);
    } catch (err) {
      next(err);
    }
  };

  const download = async (req, res, next) => {
    try {
      const { buffer, fileName } = await service.getHrLetterTemplate(
        kind,
        req.organization.id,
        req.params.id
      );
      res.setHeader(
        'Content-Type',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
      );
      res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
      return res.send(buffer);
    } catch (err) {
      next(err);
    }
  };

  const preview = async (req, res, next) => {
    try {
      const { buffer, isCustom } = await service.getHrLetterTemplate(
        kind,
        req.organization.id,
        req.params.id
      );
      const company = await service.getCompanyDetails(req.organization.id, req.params.id);

      const mockRecord = isOffer
        ? {
            offerNumber: 'OFF-PREVIEW-001',
            candidateName: 'Aarav Sharma',
            candidateEmail: 'aarav.sharma@example.com',
            candidatePhone: '+91 98765 43210',
            candidateAddress: '42 MG Road, Bengaluru, Karnataka',
            designation: 'Senior Software Engineer',
            employmentType: 'FULL_TIME',
            workLocation: 'Bengaluru / Hybrid',
            salaryCtc: 120000000,
            offerDate: new Date().toISOString(),
            joiningDate: new Date(Date.now() + 15 * 86400000).toISOString(),
            formatType: 'STANDARD',
            company,
            department: { departmentName: 'Engineering' },
            documentData: {
              compensationItems: [
                { component: 'Basic Salary', monthlyAmount: 50000, annualAmount: 600000 },
                { component: 'House Rent Allowance (HRA)', monthlyAmount: 25000, annualAmount: 300000 },
                { component: 'Special & Performance Allowance', monthlyAmount: 25000, annualAmount: 300000 },
              ],
              amountInWords: 'Twelve Lakh Rupees Only',
              page1Sections: [
                { header: 'Role & Responsibilities:', content: 'Lead full-stack architecture, code reviews, and sprint delivery.' },
              ],
              page2Sections: [
                { header: 'Probation & Notice Period:', content: 'Six (6) months probation followed by 60 days notice period.' },
              ],
            },
          }
        : {
            letterNumber: 'JNL-PREVIEW-001',
            employeeName: 'Aarav Sharma',
            employeeEmail: 'aarav.sharma@example.com',
            employeeCode: 'EMP-0001',
            designation: 'Senior Software Engineer',
            workLocation: 'Bengaluru',
            reportingManager: 'VP of Engineering',
            probationMonths: 6,
            salaryCtc: 120000000,
            joiningDate: new Date().toISOString(),
            formatType: 'STANDARD',
            company,
            department: { departmentName: 'Engineering' },
            documentData: {
              compensationItems: [
                { component: 'Basic Salary', monthlyAmount: 50000, annualAmount: 600000 },
                { component: 'House Rent Allowance (HRA)', monthlyAmount: 25000, annualAmount: 300000 },
                { component: 'Special & Performance Allowance', monthlyAmount: 25000, annualAmount: 300000 },
              ],
              amountInWords: 'Twelve Lakh Rupees Only',
              page1Sections: [
                { header: 'Reporting & Onboarding:', content: 'Please report at 9:30 AM with original identity and academic documents.' },
              ],
            },
          };

      const docxBuffer = isOffer
        ? await docxService.generateOfferDocx(mockRecord, buffer)
        : await docxService.generateJoiningDocx(mockRecord, buffer);
      const prefix = isCustom ? `company_${kind}_custom_preview` : `default_${kind}_preview`;

      res.setHeader(
        'Content-Type',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
      );
      res.setHeader('Content-Disposition', `attachment; filename="${prefix}.docx"`);
      return res.send(docxBuffer);
    } catch (err) {
      next(err);
    }
  };

  const sample = async (req, res, next) => {
    try {
      const buffer = isOffer
        ? await docxService.getDefaultOfferTemplateBuffer()
        : await docxService.getDefaultJoiningTemplateBuffer();
      res.setHeader(
        'Content-Type',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
      );
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="starter_${kind}_template.docx"`
      );
      return res.send(buffer);
    } catch (err) {
      next(err);
    }
  };

  const remove = async (req, res, next) => {
    try {
      const result = await service.deleteHrLetterTemplate(
        kind,
        req.organization.id,
        req.params.id
      );
      return success(res, `${label} template reverted to default format`, result);
    } catch (err) {
      next(err);
    }
  };

  return { upload, download, preview, sample, remove };
};

const offerTpl = makeHrTemplateHandlers('offer');
const joiningTpl = makeHrTemplateHandlers('joining');

module.exports = {
  listCompanies,
  getCompany,
  createCompany,
  updateCompany,
  updateCompanyStatus,
  getCompanySettings,
  updateCompanySettings,
  uploadQuotationTemplate,
  downloadQuotationTemplate,
  previewQuotationTemplate,
  downloadSampleTemplate,
  deleteQuotationTemplate,
  uploadBillTemplate,
  downloadBillTemplate,
  previewBillTemplate,
  downloadSampleBillTemplate,
  deleteBillTemplate,
  uploadReceiptTemplate,
  downloadReceiptTemplate,
  previewReceiptTemplate,
  downloadSampleReceiptTemplate,
  deleteReceiptTemplate,
  uploadOfferTemplate: offerTpl.upload,
  downloadOfferTemplate: offerTpl.download,
  previewOfferTemplate: offerTpl.preview,
  downloadSampleOfferTemplate: offerTpl.sample,
  deleteOfferTemplate: offerTpl.remove,
  uploadJoiningTemplate: joiningTpl.upload,
  downloadJoiningTemplate: joiningTpl.download,
  previewJoiningTemplate: joiningTpl.preview,
  downloadSampleJoiningTemplate: joiningTpl.sample,
  deleteJoiningTemplate: joiningTpl.remove,
};

