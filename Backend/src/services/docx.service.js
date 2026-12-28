const fs = require('fs');
const path = require('path');
const PizZip = require('pizzip');
const Docxtemplater = require('docxtemplater');
const {
  Document,
  Packer,
  Paragraph,
  Table,
  TableRow,
  TableCell,
  TextRun,
  WidthType,
  AlignmentType,
  BorderStyle,
  HeadingLevel,
} = require('docx');

/**
 * Format paise to INR display string
 */
const formatRupees = (paise) => {
  if (!paise && paise !== 0 && paise !== '0') return '₹0.00';
  const num = Number(paise) / 100;
  return `₹ ${num.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
};

/**
 * Format date string to DD/MM/YYYY
 */
const formatDate = (dateVal) => {
  if (!dateVal) return '-';
  try {
    const d = new Date(dateVal);
    if (isNaN(d.getTime())) return String(dateVal);
    return d.toLocaleDateString('en-IN', { day: '2-digit', month: '2-digit', year: 'numeric' });
  } catch {
    return String(dateVal);
  }
};

/**
 * Build the default professional Word starter template buffer using `docx`
 */
const buildDefaultTemplateBuffer = async () => {
  const tableBorder = {
    top: { style: BorderStyle.SINGLE, size: 1, color: 'D1D5DB' },
    bottom: { style: BorderStyle.SINGLE, size: 1, color: 'D1D5DB' },
    left: { style: BorderStyle.SINGLE, size: 1, color: 'D1D5DB' },
    right: { style: BorderStyle.SINGLE, size: 1, color: 'D1D5DB' },
  };

  const doc = new Document({
    sections: [
      {
        properties: {
          page: {
            margin: { top: 720, bottom: 720, left: 720, right: 720 },
          },
        },
        children: [
          // Header Table (Company branding left, Quotation title right)
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            borders: {
              top: { style: BorderStyle.NONE },
              bottom: { style: BorderStyle.SINGLE, size: 8, color: '2563EB' },
              left: { style: BorderStyle.NONE },
              right: { style: BorderStyle.NONE },
            },
            rows: [
              new TableRow({
                children: [
                  new TableCell({
                    width: { size: 60, type: WidthType.PERCENTAGE },
                    children: [
                      new Paragraph({
                        children: [
                          new TextRun({ text: '{companyName}', bold: true, size: 30, color: '1E3A8A' }),
                        ],
                      }),
                      new Paragraph({
                        children: [new TextRun({ text: '{companyAddress}', size: 18, color: '4B5563' })],
                      }),
                      new Paragraph({
                        children: [
                          new TextRun({ text: 'GSTIN: ', bold: true, size: 18 }),
                          new TextRun({ text: '{companyGstin}', size: 18, color: '374151' }),
                          new TextRun({ text: '  |  PAN: ', bold: true, size: 18 }),
                          new TextRun({ text: '{companyPan}', size: 18, color: '374151' }),
                        ],
                      }),
                      new Paragraph({
                        children: [
                          new TextRun({ text: 'Email: ', bold: true, size: 18 }),
                          new TextRun({ text: '{companyEmail}', size: 18, color: '374151' }),
                          new TextRun({ text: '  |  Phone: ', bold: true, size: 18 }),
                          new TextRun({ text: '{companyPhone}', size: 18, color: '374151' }),
                        ],
                      }),
                    ],
                  }),
                  new TableCell({
                    width: { size: 40, type: WidthType.PERCENTAGE },
                    children: [
                      new Paragraph({
                        alignment: AlignmentType.RIGHT,
                        children: [
                          new TextRun({ text: 'QUOTATION', bold: true, size: 32, color: '1E40AF' }),
                        ],
                      }),
                      new Paragraph({
                        alignment: AlignmentType.RIGHT,
                        children: [
                          new TextRun({ text: 'Quote #: ', bold: true, size: 19 }),
                          new TextRun({ text: '{quotationNumber}', size: 19, bold: true, color: '111827' }),
                        ],
                      }),
                      new Paragraph({
                        alignment: AlignmentType.RIGHT,
                        children: [
                          new TextRun({ text: 'Date: ', bold: true, size: 18 }),
                          new TextRun({ text: '{quotationDate}', size: 18 }),
                        ],
                      }),
                      new Paragraph({
                        alignment: AlignmentType.RIGHT,
                        children: [
                          new TextRun({ text: 'Valid Until: ', bold: true, size: 18 }),
                          new TextRun({ text: '{validUntil}', size: 18 }),
                        ],
                      }),
                    ],
                  }),
                ],
              }),
            ],
          }),

          // Spacing
          new Paragraph({ text: '', spacing: { before: 200 } }),

          // Client and Project Table
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            borders: tableBorder,
            rows: [
              new TableRow({
                children: [
                  new TableCell({
                    width: { size: 55, type: WidthType.PERCENTAGE },
                    shading: { fill: 'F8FAFC' },
                    children: [
                      new Paragraph({
                        children: [new TextRun({ text: 'QUOTATION FOR (CLIENT)', bold: true, size: 18, color: '1E3A8A' })],
                      }),
                      new Paragraph({
                        children: [new TextRun({ text: '{clientName}', bold: true, size: 20 })],
                      }),
                      new Paragraph({
                        children: [new TextRun({ text: '{clientAddress}', size: 18, color: '4B5563' })],
                      }),
                      new Paragraph({
                        children: [
                          new TextRun({ text: 'GSTIN: ', bold: true, size: 18 }),
                          new TextRun({ text: '{clientGstin}', size: 18 }),
                          new TextRun({ text: '  |  Contact: ', bold: true, size: 18 }),
                          new TextRun({ text: '{clientPhone}', size: 18 }),
                        ],
                      }),
                    ],
                  }),
                  new TableCell({
                    width: { size: 45, type: WidthType.PERCENTAGE },
                    shading: { fill: 'F8FAFC' },
                    children: [
                      new Paragraph({
                        children: [new TextRun({ text: 'PROJECT / REFERENCE', bold: true, size: 18, color: '1E3A8A' })],
                      }),
                      new Paragraph({
                        children: [new TextRun({ text: '{projectName}', bold: true, size: 20 })],
                      }),
                      new Paragraph({
                        children: [new TextRun({ text: '{description}', size: 18, color: '4B5563' })],
                      }),
                    ],
                  }),
                ],
              }),
            ],
          }),

          // Spacing
          new Paragraph({ text: '', spacing: { before: 240 } }),

          // Items Table
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            borders: tableBorder,
            rows: [
              // Table Header
              new TableRow({
                tableHeader: true,
                children: [
                  new TableCell({
                    width: { size: 6, type: WidthType.PERCENTAGE },
                    shading: { fill: '1E40AF' },
                    children: [
                      new Paragraph({
                        alignment: AlignmentType.CENTER,
                        children: [new TextRun({ text: '#', bold: true, color: 'FFFFFF', size: 17 })],
                      }),
                    ],
                  }),
                  new TableCell({
                    width: { size: 44, type: WidthType.PERCENTAGE },
                    shading: { fill: '1E40AF' },
                    children: [
                      new Paragraph({
                        children: [new TextRun({ text: 'Description', bold: true, color: 'FFFFFF', size: 17 })],
                      }),
                    ],
                  }),
                  new TableCell({
                    width: { size: 10, type: WidthType.PERCENTAGE },
                    shading: { fill: '1E40AF' },
                    children: [
                      new Paragraph({
                        alignment: AlignmentType.CENTER,
                        children: [new TextRun({ text: 'Qty', bold: true, color: 'FFFFFF', size: 17 })],
                      }),
                    ],
                  }),
                  new TableCell({
                    width: { size: 10, type: WidthType.PERCENTAGE },
                    shading: { fill: '1E40AF' },
                    children: [
                      new Paragraph({
                        alignment: AlignmentType.CENTER,
                        children: [new TextRun({ text: 'Unit', bold: true, color: 'FFFFFF', size: 17 })],
                      }),
                    ],
                  }),
                  new TableCell({
                    width: { size: 14, type: WidthType.PERCENTAGE },
                    shading: { fill: '1E40AF' },
                    children: [
                      new Paragraph({
                        alignment: AlignmentType.RIGHT,
                        children: [new TextRun({ text: 'Rate', bold: true, color: 'FFFFFF', size: 17 })],
                      }),
                    ],
                  }),
                  new TableCell({
                    width: { size: 16, type: WidthType.PERCENTAGE },
                    shading: { fill: '1E40AF' },
                    children: [
                      new Paragraph({
                        alignment: AlignmentType.RIGHT,
                        children: [new TextRun({ text: 'Total', bold: true, color: 'FFFFFF', size: 17 })],
                      }),
                    ],
                  }),
                ],
              }),
              // Loop Row for Docxtemplater
              new TableRow({
                children: [
                  new TableCell({
                    width: { size: 6, type: WidthType.PERCENTAGE },
                    children: [
                      new Paragraph({
                        alignment: AlignmentType.CENTER,
                        children: [new TextRun({ text: '{#items}{index}', size: 18 })],
                      }),
                    ],
                  }),
                  new TableCell({
                    width: { size: 44, type: WidthType.PERCENTAGE },
                    children: [
                      new Paragraph({
                        children: [new TextRun({ text: '{description}', size: 18 })],
                      }),
                    ],
                  }),
                  new TableCell({
                    width: { size: 10, type: WidthType.PERCENTAGE },
                    children: [
                      new Paragraph({
                        alignment: AlignmentType.CENTER,
                        children: [new TextRun({ text: '{quantity}', size: 18 })],
                      }),
                    ],
                  }),
                  new TableCell({
                    width: { size: 10, type: WidthType.PERCENTAGE },
                    children: [
                      new Paragraph({
                        alignment: AlignmentType.CENTER,
                        children: [new TextRun({ text: '{unit}', size: 18 })],
                      }),
                    ],
                  }),
                  new TableCell({
                    width: { size: 14, type: WidthType.PERCENTAGE },
                    children: [
                      new Paragraph({
                        alignment: AlignmentType.RIGHT,
                        children: [new TextRun({ text: '{rate}', size: 18 })],
                      }),
                    ],
                  }),
                  new TableCell({
                    width: { size: 16, type: WidthType.PERCENTAGE },
                    children: [
                      new Paragraph({
                        alignment: AlignmentType.RIGHT,
                        children: [new TextRun({ text: '{totalAmount}{/items}', size: 18, bold: true })],
                      }),
                    ],
                  }),
                ],
              }),
            ],
          }),

          // Spacing
          new Paragraph({ text: '', spacing: { before: 160 } }),

          // Totals Section Table (Aligned to right)
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            borders: {
              top: { style: BorderStyle.NONE },
              bottom: { style: BorderStyle.NONE },
              left: { style: BorderStyle.NONE },
              right: { style: BorderStyle.NONE },
            },
            rows: [
              new TableRow({
                children: [
                  new TableCell({
                    width: { size: 55, type: WidthType.PERCENTAGE },
                    children: [
                      new Paragraph({
                        children: [new TextRun({ text: 'Terms & Conditions:', bold: true, size: 18 })],
                      }),
                      new Paragraph({
                        children: [new TextRun({ text: '{termsAndConditions}', size: 16, color: '4B5563' })],
                      }),
                    ],
                  }),
                  new TableCell({
                    width: { size: 45, type: WidthType.PERCENTAGE },
                    children: [
                      new Paragraph({
                        alignment: AlignmentType.RIGHT,
                        children: [
                          new TextRun({ text: 'Subtotal:  ', size: 18 }),
                          new TextRun({ text: '{subtotal}', size: 18, bold: true }),
                        ],
                      }),
                      new Paragraph({
                        alignment: AlignmentType.RIGHT,
                        children: [
                          new TextRun({ text: 'Tax Total:  ', size: 18 }),
                          new TextRun({ text: '{taxTotal}', size: 18, bold: true }),
                        ],
                      }),
                      new Paragraph({
                        alignment: AlignmentType.RIGHT,
                        children: [
                          new TextRun({ text: 'Discount:  ', size: 18 }),
                          new TextRun({ text: '{discountTotal}', size: 18 }),
                        ],
                      }),
                      new Paragraph({
                        alignment: AlignmentType.RIGHT,
                        spacing: { before: 80 },
                        children: [
                          new TextRun({ text: 'Grand Total:  ', bold: true, size: 22, color: '1E40AF' }),
                          new TextRun({ text: '{grandTotal}', bold: true, size: 22, color: '1E40AF' }),
                        ],
                      }),
                    ],
                  }),
                ],
              }),
            ],
          }),

          // Signatory footer
          new Paragraph({ text: '', spacing: { before: 600 } }),
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            borders: {
              top: { style: BorderStyle.NONE },
              bottom: { style: BorderStyle.NONE },
              left: { style: BorderStyle.NONE },
              right: { style: BorderStyle.NONE },
            },
            rows: [
              new TableRow({
                children: [
                  new TableCell({
                    width: { size: 50, type: WidthType.PERCENTAGE },
                    children: [
                      new Paragraph({
                        children: [new TextRun({ text: 'Client Acceptance (Sign & Stamp)', size: 17, color: '6B7280' })],
                      }),
                    ],
                  }),
                  new TableCell({
                    width: { size: 50, type: WidthType.PERCENTAGE },
                    children: [
                      new Paragraph({
                        alignment: AlignmentType.RIGHT,
                        children: [
                          new TextRun({ text: 'For {companyName}', bold: true, size: 17 }),
                        ],
                      }),
                      new Paragraph({
                        alignment: AlignmentType.RIGHT,
                        spacing: { before: 300 },
                        children: [
                          new TextRun({ text: 'Authorized Signatory', size: 17, color: '6B7280' }),
                        ],
                      }),
                    ],
                  }),
                ],
              }),
            ],
          }),
        ],
      },
    ],
  });

  return await Packer.toBuffer(doc);
};

let cachedDefaultBuffer = null;

const getDefaultTemplateBuffer = async () => {
  if (!cachedDefaultBuffer) {
    cachedDefaultBuffer = await buildDefaultTemplateBuffer();
  }
  return cachedDefaultBuffer;
};

/**
 * Build the default professional Word invoice/bill starter template buffer
 */
const buildDefaultBillTemplateBuffer = async () => {
  const tableBorder = {
    top: { style: BorderStyle.SINGLE, size: 1, color: 'D1D5DB' },
    bottom: { style: BorderStyle.SINGLE, size: 1, color: 'D1D5DB' },
    left: { style: BorderStyle.SINGLE, size: 1, color: 'D1D5DB' },
    right: { style: BorderStyle.SINGLE, size: 1, color: 'D1D5DB' },
  };

  const doc = new Document({
    sections: [
      {
        properties: {
          page: {
            margin: { top: 720, bottom: 720, left: 720, right: 720 },
          },
        },
        children: [
          // Header Table
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            borders: {
              top: { style: BorderStyle.NONE },
              bottom: { style: BorderStyle.SINGLE, size: 8, color: '1E40AF' },
              left: { style: BorderStyle.NONE },
              right: { style: BorderStyle.NONE },
            },
            rows: [
              new TableRow({
                children: [
                  new TableCell({
                    width: { size: 60, type: WidthType.PERCENTAGE },
                    children: [
                      new Paragraph({
                        children: [
                          new TextRun({ text: '{companyName}', bold: true, size: 30, color: '1E3A8A' }),
                        ],
                      }),
                      new Paragraph({
                        children: [new TextRun({ text: '{companyAddress}', size: 18, color: '4B5563' })],
                      }),
                      new Paragraph({
                        children: [
                          new TextRun({ text: 'GSTIN: ', bold: true, size: 18 }),
                          new TextRun({ text: '{companyGstin}', size: 18, color: '374151' }),
                          new TextRun({ text: '  |  PAN: ', bold: true, size: 18 }),
                          new TextRun({ text: '{companyPan}', size: 18, color: '374151' }),
                        ],
                      }),
                      new Paragraph({
                        children: [
                          new TextRun({ text: 'Email: ', bold: true, size: 18 }),
                          new TextRun({ text: '{companyEmail}', size: 18, color: '374151' }),
                          new TextRun({ text: '  |  Phone: ', bold: true, size: 18 }),
                          new TextRun({ text: '{companyPhone}', size: 18, color: '374151' }),
                        ],
                      }),
                    ],
                  }),
                  new TableCell({
                    width: { size: 40, type: WidthType.PERCENTAGE },
                    children: [
                      new Paragraph({
                        alignment: AlignmentType.RIGHT,
                        children: [
                          new TextRun({ text: 'TAX INVOICE', bold: true, size: 32, color: '1E40AF' }),
                        ],
                      }),
                      new Paragraph({
                        alignment: AlignmentType.RIGHT,
                        children: [
                          new TextRun({ text: 'Invoice #: ', bold: true, size: 19 }),
                          new TextRun({ text: '{billNumber}', size: 19, bold: true, color: '111827' }),
                        ],
                      }),
                      new Paragraph({
                        alignment: AlignmentType.RIGHT,
                        children: [
                          new TextRun({ text: 'Date: ', bold: true, size: 18 }),
                          new TextRun({ text: '{billDate}', size: 18 }),
                        ],
                      }),
                      new Paragraph({
                        alignment: AlignmentType.RIGHT,
                        children: [
                          new TextRun({ text: 'Due Date: ', bold: true, size: 18 }),
                          new TextRun({ text: '{dueDate}', size: 18 }),
                        ],
                      }),
                      new Paragraph({
                        alignment: AlignmentType.RIGHT,
                        children: [
                          new TextRun({ text: 'Billing Type: ', bold: true, size: 18 }),
                          new TextRun({ text: '{billType}', size: 18, color: '2563EB' }),
                        ],
                      }),
                    ],
                  }),
                ],
              }),
            ],
          }),

          new Paragraph({ text: '', spacing: { before: 200 } }),

          // Client and Project/Job Context
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            borders: tableBorder,
            rows: [
              new TableRow({
                children: [
                  new TableCell({
                    width: { size: 55, type: WidthType.PERCENTAGE },
                    shading: { fill: 'F8FAFC' },
                    children: [
                      new Paragraph({
                        children: [new TextRun({ text: 'BILLED TO (CLIENT)', bold: true, size: 18, color: '1E3A8A' })],
                      }),
                      new Paragraph({
                        children: [new TextRun({ text: '{clientName}', bold: true, size: 20 })],
                      }),
                      new Paragraph({
                        children: [new TextRun({ text: '{clientAddress}', size: 18, color: '4B5563' })],
                      }),
                      new Paragraph({
                        children: [
                          new TextRun({ text: 'GSTIN: ', bold: true, size: 18 }),
                          new TextRun({ text: '{clientGstin}', size: 18 }),
                          new TextRun({ text: '  |  Contact: ', bold: true, size: 18 }),
                          new TextRun({ text: '{clientPhone}', size: 18 }),
                        ],
                      }),
                    ],
                  }),
                  new TableCell({
                    width: { size: 45, type: WidthType.PERCENTAGE },
                    shading: { fill: 'F8FAFC' },
                    children: [
                      new Paragraph({
                        children: [new TextRun({ text: 'PROJECT & JOB CONTEXT', bold: true, size: 18, color: '1E3A8A' })],
                      }),
                      new Paragraph({
                        children: [new TextRun({ text: '{projectName}', bold: true, size: 20 })],
                      }),
                      new Paragraph({
                        children: [new TextRun({ text: '{description}', size: 18, color: '4B5563' })],
                      }),
                    ],
                  }),
                ],
              }),
            ],
          }),

          new Paragraph({ text: '', spacing: { before: 240 } }),

          // Items Table
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            borders: tableBorder,
            rows: [
              new TableRow({
                tableHeader: true,
                children: [
                  new TableCell({
                    width: { size: 6, type: WidthType.PERCENTAGE },
                    shading: { fill: '1E40AF' },
                    children: [
                      new Paragraph({
                        alignment: AlignmentType.CENTER,
                        children: [new TextRun({ text: '#', bold: true, color: 'FFFFFF', size: 17 })],
                      }),
                    ],
                  }),
                  new TableCell({
                    width: { size: 42, type: WidthType.PERCENTAGE },
                    shading: { fill: '1E40AF' },
                    children: [
                      new Paragraph({
                        children: [new TextRun({ text: 'Item Description', bold: true, color: 'FFFFFF', size: 17 })],
                      }),
                    ],
                  }),
                  new TableCell({
                    width: { size: 10, type: WidthType.PERCENTAGE },
                    shading: { fill: '1E40AF' },
                    children: [
                      new Paragraph({
                        alignment: AlignmentType.CENTER,
                        children: [new TextRun({ text: 'Qty', bold: true, color: 'FFFFFF', size: 17 })],
                      }),
                    ],
                  }),
                  new TableCell({
                    width: { size: 14, type: WidthType.PERCENTAGE },
                    shading: { fill: '1E40AF' },
                    children: [
                      new Paragraph({
                        alignment: AlignmentType.RIGHT,
                        children: [new TextRun({ text: 'Rate', bold: true, color: 'FFFFFF', size: 17 })],
                      }),
                    ],
                  }),
                  new TableCell({
                    width: { size: 12, type: WidthType.PERCENTAGE },
                    shading: { fill: '1E40AF' },
                    children: [
                      new Paragraph({
                        alignment: AlignmentType.RIGHT,
                        children: [new TextRun({ text: 'TAX %', bold: true, color: 'FFFFFF', size: 17 })],
                      }),
                    ],
                  }),
                  new TableCell({
                    width: { size: 16, type: WidthType.PERCENTAGE },
                    shading: { fill: '1E40AF' },
                    children: [
                      new Paragraph({
                        alignment: AlignmentType.RIGHT,
                        children: [new TextRun({ text: 'Line Total', bold: true, color: 'FFFFFF', size: 17 })],
                      }),
                    ],
                  }),
                ],
              }),
              new TableRow({
                children: [
                  new TableCell({
                    children: [
                      new Paragraph({
                        alignment: AlignmentType.CENTER,
                        children: [new TextRun({ text: '{#items}{index}', size: 18 })],
                      }),
                    ],
                  }),
                  new TableCell({
                    children: [
                      new Paragraph({
                        children: [new TextRun({ text: '{description}', size: 18 })],
                      }),
                    ],
                  }),
                  new TableCell({
                    children: [
                      new Paragraph({
                        alignment: AlignmentType.CENTER,
                        children: [new TextRun({ text: '{quantity}', size: 18 })],
                      }),
                    ],
                  }),
                  new TableCell({
                    children: [
                      new Paragraph({
                        alignment: AlignmentType.RIGHT,
                        children: [new TextRun({ text: '{rate}', size: 18 })],
                      }),
                    ],
                  }),
                  new TableCell({
                    children: [
                      new Paragraph({
                        alignment: AlignmentType.RIGHT,
                        children: [new TextRun({ text: '{taxRate}%', size: 18 })],
                      }),
                    ],
                  }),
                  new TableCell({
                    children: [
                      new Paragraph({
                        alignment: AlignmentType.RIGHT,
                        children: [new TextRun({ text: '{totalAmount}{/items}', size: 18, bold: true })],
                      }),
                    ],
                  }),
                ],
              }),
            ],
          }),

          new Paragraph({ text: '', spacing: { before: 160 } }),

          // Totals Section
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            borders: {
              top: { style: BorderStyle.NONE },
              bottom: { style: BorderStyle.NONE },
              left: { style: BorderStyle.NONE },
              right: { style: BorderStyle.NONE },
            },
            rows: [
              new TableRow({
                children: [
                  new TableCell({
                    width: { size: 50, type: WidthType.PERCENTAGE },
                    children: [
                      new Paragraph({
                        children: [new TextRun({ text: 'Terms & Conditions:', bold: true, size: 18 })],
                      }),
                      new Paragraph({
                        children: [new TextRun({ text: '{termsAndConditions}', size: 16, color: '4B5563' })],
                      }),
                    ],
                  }),
                  new TableCell({
                    width: { size: 50, type: WidthType.PERCENTAGE },
                    children: [
                      new Paragraph({
                        alignment: AlignmentType.RIGHT,
                        children: [
                          new TextRun({ text: 'Main (Taxable Amount):  ', size: 18 }),
                          new TextRun({ text: '{mainAmount}', size: 18, bold: true }),
                        ],
                      }),
                      new Paragraph({
                        alignment: AlignmentType.RIGHT,
                        children: [
                          new TextRun({ text: 'TAX (GST Amount):  ', size: 18 }),
                          new TextRun({ text: '{taxAmount}', size: 18, bold: true, color: '7C3AED' }),
                        ],
                      }),
                      new Paragraph({
                        alignment: AlignmentType.RIGHT,
                        spacing: { before: 80 },
                        children: [
                          new TextRun({ text: 'Grand Total:  ', bold: true, size: 22, color: '1E40AF' }),
                          new TextRun({ text: '{totalAmount}', bold: true, size: 22, color: '1E40AF' }),
                        ],
                      }),
                      new Paragraph({
                        alignment: AlignmentType.RIGHT,
                        children: [
                          new TextRun({ text: 'Total Received:  ', size: 18, color: '16A34A' }),
                          new TextRun({ text: '{totalReceived}', size: 18, bold: true, color: '16A34A' }),
                        ],
                      }),
                      new Paragraph({
                        alignment: AlignmentType.RIGHT,
                        children: [
                          new TextRun({ text: 'Balance Outstanding Due:  ', bold: true, size: 18, color: 'DC2626' }),
                          new TextRun({ text: '{outstandingAmount}', bold: true, size: 18, color: 'DC2626' }),
                        ],
                      }),
                    ],
                  }),
                ],
              }),
            ],
          }),

          // Signatory footer
          new Paragraph({ text: '', spacing: { before: 600 } }),
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            borders: {
              top: { style: BorderStyle.NONE },
              bottom: { style: BorderStyle.NONE },
              left: { style: BorderStyle.NONE },
              right: { style: BorderStyle.NONE },
            },
            rows: [
              new TableRow({
                children: [
                  new TableCell({
                    width: { size: 50, type: WidthType.PERCENTAGE },
                    children: [
                      new Paragraph({
                        children: [new TextRun({ text: 'Customer Acknowledgment (Sign & Stamp)', size: 17, color: '6B7280' })],
                      }),
                    ],
                  }),
                  new TableCell({
                    width: { size: 50, type: WidthType.PERCENTAGE },
                    children: [
                      new Paragraph({
                        alignment: AlignmentType.RIGHT,
                        children: [
                          new TextRun({ text: 'For {companyName}', bold: true, size: 17 }),
                        ],
                      }),
                      new Paragraph({
                        alignment: AlignmentType.RIGHT,
                        spacing: { before: 300 },
                        children: [
                          new TextRun({ text: 'Authorized Signatory', size: 17, color: '6B7280' }),
                        ],
                      }),
                    ],
                  }),
                ],
              }),
            ],
          }),
        ],
      },
    ],
  });

  return await Packer.toBuffer(doc);
};

let cachedDefaultBillBuffer = null;

const getDefaultBillTemplateBuffer = async () => {
  if (!cachedDefaultBillBuffer) {
    cachedDefaultBillBuffer = await buildDefaultBillTemplateBuffer();
  }
  return cachedDefaultBillBuffer;
};

/**
 * Build invoice body template specifically for letterhead documents (without repeating company header)
 */
const buildLetterheadBillBodyBuffer = async () => {
  const tableBorder = {
    top: { style: BorderStyle.SINGLE, size: 1, color: 'D1D5DB' },
    bottom: { style: BorderStyle.SINGLE, size: 1, color: 'D1D5DB' },
    left: { style: BorderStyle.SINGLE, size: 1, color: 'D1D5DB' },
    right: { style: BorderStyle.SINGLE, size: 1, color: 'D1D5DB' },
  };

  const doc = new Document({
    sections: [
      {
        children: [
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            borders: {
              top: { style: BorderStyle.SINGLE, size: 6, color: '1E40AF' },
              bottom: { style: BorderStyle.SINGLE, size: 6, color: '1E40AF' },
              left: { style: BorderStyle.NONE },
              right: { style: BorderStyle.NONE },
            },
            rows: [
              new TableRow({
                children: [
                  new TableCell({
                    width: { size: 50, type: WidthType.PERCENTAGE },
                    children: [
                      new Paragraph({
                        children: [
                          new TextRun({ text: 'TAX INVOICE', bold: true, size: 28, color: '1E40AF' }),
                        ],
                      }),
                      new Paragraph({
                        children: [
                          new TextRun({ text: 'Billing Mode: ', bold: true, size: 17 }),
                          new TextRun({ text: '{billType}', size: 17, color: '2563EB' }),
                        ],
                      }),
                    ],
                  }),
                  new TableCell({
                    width: { size: 50, type: WidthType.PERCENTAGE },
                    children: [
                      new Paragraph({
                        alignment: AlignmentType.RIGHT,
                        children: [
                          new TextRun({ text: 'Invoice #: ', bold: true, size: 20 }),
                          new TextRun({ text: '{billNumber}', size: 20, bold: true, color: '111827' }),
                        ],
                      }),
                      new Paragraph({
                        alignment: AlignmentType.RIGHT,
                        children: [
                          new TextRun({ text: 'Date: ', bold: true, size: 17 }),
                          new TextRun({ text: '{billDate}', size: 17 }),
                          new TextRun({ text: '  |  Due: ', bold: true, size: 17 }),
                          new TextRun({ text: '{dueDate}', size: 17 }),
                        ],
                      }),
                    ],
                  }),
                ],
              }),
            ],
          }),

          new Paragraph({ text: '', spacing: { before: 160 } }),

          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            borders: tableBorder,
            rows: [
              new TableRow({
                children: [
                  new TableCell({
                    width: { size: 55, type: WidthType.PERCENTAGE },
                    shading: { fill: 'F8FAFC' },
                    children: [
                      new Paragraph({
                        children: [new TextRun({ text: 'BILLED TO (CLIENT)', bold: true, size: 18, color: '1E3A8A' })],
                      }),
                      new Paragraph({
                        children: [new TextRun({ text: '{clientName}', bold: true, size: 20 })],
                      }),
                      new Paragraph({
                        children: [new TextRun({ text: '{clientAddress}', size: 18, color: '4B5563' })],
                      }),
                      new Paragraph({
                        children: [
                          new TextRun({ text: 'GSTIN: ', bold: true, size: 18 }),
                          new TextRun({ text: '{clientGstin}', size: 18 }),
                          new TextRun({ text: '  |  Contact: ', bold: true, size: 18 }),
                          new TextRun({ text: '{clientPhone}', size: 18 }),
                        ],
                      }),
                    ],
                  }),
                  new TableCell({
                    width: { size: 45, type: WidthType.PERCENTAGE },
                    shading: { fill: 'F8FAFC' },
                    children: [
                      new Paragraph({
                        children: [new TextRun({ text: 'PROJECT & JOB CONTEXT', bold: true, size: 18, color: '1E3A8A' })],
                      }),
                      new Paragraph({
                        children: [new TextRun({ text: '{projectName}', bold: true, size: 20 })],
                      }),
                      new Paragraph({
                        children: [new TextRun({ text: '{description}', size: 18, color: '4B5563' })],
                      }),
                    ],
                  }),
                ],
              }),
            ],
          }),

          new Paragraph({ text: '', spacing: { before: 200 } }),

          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            borders: tableBorder,
            rows: [
              new TableRow({
                tableHeader: true,
                children: [
                  new TableCell({
                    width: { size: 6, type: WidthType.PERCENTAGE },
                    shading: { fill: '1E40AF' },
                    children: [
                      new Paragraph({
                        alignment: AlignmentType.CENTER,
                        children: [new TextRun({ text: '#', bold: true, color: 'FFFFFF', size: 17 })],
                      }),
                    ],
                  }),
                  new TableCell({
                    width: { size: 44, type: WidthType.PERCENTAGE },
                    shading: { fill: '1E40AF' },
                    children: [
                      new Paragraph({
                        children: [new TextRun({ text: 'Item Description', bold: true, color: 'FFFFFF', size: 17 })],
                      }),
                    ],
                  }),
                  new TableCell({
                    width: { size: 10, type: WidthType.PERCENTAGE },
                    shading: { fill: '1E40AF' },
                    children: [
                      new Paragraph({
                        alignment: AlignmentType.CENTER,
                        children: [new TextRun({ text: 'Qty', bold: true, color: 'FFFFFF', size: 17 })],
                      }),
                    ],
                  }),
                  new TableCell({
                    width: { size: 14, type: WidthType.PERCENTAGE },
                    shading: { fill: '1E40AF' },
                    children: [
                      new Paragraph({
                        alignment: AlignmentType.RIGHT,
                        children: [new TextRun({ text: 'Rate', bold: true, color: 'FFFFFF', size: 17 })],
                      }),
                    ],
                  }),
                  new TableCell({
                    width: { size: 10, type: WidthType.PERCENTAGE },
                    shading: { fill: '1E40AF' },
                    children: [
                      new Paragraph({
                        alignment: AlignmentType.RIGHT,
                        children: [new TextRun({ text: 'TAX', bold: true, color: 'FFFFFF', size: 17 })],
                      }),
                    ],
                  }),
                  new TableCell({
                    width: { size: 16, type: WidthType.PERCENTAGE },
                    shading: { fill: '1E40AF' },
                    children: [
                      new Paragraph({
                        alignment: AlignmentType.RIGHT,
                        children: [new TextRun({ text: 'Total', bold: true, color: 'FFFFFF', size: 17 })],
                      }),
                    ],
                  }),
                ],
              }),
              new TableRow({
                children: [
                  new TableCell({
                    children: [
                      new Paragraph({
                        alignment: AlignmentType.CENTER,
                        children: [new TextRun({ text: '{#items}{index}', size: 18 })],
                      }),
                    ],
                  }),
                  new TableCell({
                    children: [
                      new Paragraph({
                        children: [new TextRun({ text: '{description}', size: 18 })],
                      }),
                    ],
                  }),
                  new TableCell({
                    children: [
                      new Paragraph({
                        alignment: AlignmentType.CENTER,
                        children: [new TextRun({ text: '{quantity}', size: 18 })],
                      }),
                    ],
                  }),
                  new TableCell({
                    children: [
                      new Paragraph({
                        alignment: AlignmentType.RIGHT,
                        children: [new TextRun({ text: '{rate}', size: 18 })],
                      }),
                    ],
                  }),
                  new TableCell({
                    children: [
                      new Paragraph({
                        alignment: AlignmentType.RIGHT,
                        children: [new TextRun({ text: '{taxRate}%', size: 18 })],
                      }),
                    ],
                  }),
                  new TableCell({
                    children: [
                      new Paragraph({
                        alignment: AlignmentType.RIGHT,
                        children: [new TextRun({ text: '{totalAmount}{/items}', size: 18, bold: true })],
                      }),
                    ],
                  }),
                ],
              }),
            ],
          }),

          new Paragraph({ text: '', spacing: { before: 160 } }),

          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            borders: {
              top: { style: BorderStyle.NONE },
              bottom: { style: BorderStyle.NONE },
              left: { style: BorderStyle.NONE },
              right: { style: BorderStyle.NONE },
            },
            rows: [
              new TableRow({
                children: [
                  new TableCell({
                    width: { size: 50, type: WidthType.PERCENTAGE },
                    children: [
                      new Paragraph({
                        children: [new TextRun({ text: 'Terms & Conditions:', bold: true, size: 18 })],
                      }),
                      new Paragraph({
                        children: [new TextRun({ text: '{termsAndConditions}', size: 16, color: '4B5563' })],
                      }),
                    ],
                  }),
                  new TableCell({
                    width: { size: 50, type: WidthType.PERCENTAGE },
                    children: [
                      new Paragraph({
                        alignment: AlignmentType.RIGHT,
                        children: [
                          new TextRun({ text: 'Main (Taxable Amount):  ', size: 18 }),
                          new TextRun({ text: '{mainAmount}', size: 18, bold: true }),
                        ],
                      }),
                      new Paragraph({
                        alignment: AlignmentType.RIGHT,
                        children: [
                          new TextRun({ text: 'TAX (GST Amount):  ', size: 18 }),
                          new TextRun({ text: '{taxAmount}', size: 18, bold: true, color: '7C3AED' }),
                        ],
                      }),
                      new Paragraph({
                        alignment: AlignmentType.RIGHT,
                        spacing: { before: 80 },
                        children: [
                          new TextRun({ text: 'Grand Total:  ', bold: true, size: 22, color: '1E40AF' }),
                          new TextRun({ text: '{totalAmount}', bold: true, size: 22, color: '1E40AF' }),
                        ],
                      }),
                      new Paragraph({
                        alignment: AlignmentType.RIGHT,
                        children: [
                          new TextRun({ text: 'Total Received:  ', size: 18, color: '16A34A' }),
                          new TextRun({ text: '{totalReceived}', size: 18, bold: true, color: '16A34A' }),
                        ],
                      }),
                      new Paragraph({
                        alignment: AlignmentType.RIGHT,
                        children: [
                          new TextRun({ text: 'Balance Outstanding Due:  ', bold: true, size: 18, color: 'DC2626' }),
                          new TextRun({ text: '{outstandingAmount}', bold: true, size: 18, color: 'DC2626' }),
                        ],
                      }),
                    ],
                  }),
                ],
              }),
            ],
          }),

          new Paragraph({ text: '', spacing: { before: 600 } }),
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            borders: {
              top: { style: BorderStyle.NONE },
              bottom: { style: BorderStyle.NONE },
              left: { style: BorderStyle.NONE },
              right: { style: BorderStyle.NONE },
            },
            rows: [
              new TableRow({
                children: [
                  new TableCell({
                    width: { size: 50, type: WidthType.PERCENTAGE },
                    children: [
                      new Paragraph({
                        children: [new TextRun({ text: 'Customer Acknowledgment (Sign & Stamp)', size: 17, color: '6B7280' })],
                      }),
                    ],
                  }),
                  new TableCell({
                    width: { size: 50, type: WidthType.PERCENTAGE },
                    children: [
                      new Paragraph({
                        alignment: AlignmentType.RIGHT,
                        children: [
                          new TextRun({ text: 'For {companyName}', bold: true, size: 17 }),
                        ],
                      }),
                      new Paragraph({
                        alignment: AlignmentType.RIGHT,
                        spacing: { before: 300 },
                        children: [
                          new TextRun({ text: 'Authorized Signatory', size: 17, color: '6B7280' }),
                        ],
                      }),
                    ],
                  }),
                ],
              }),
            ],
          }),
        ],
      },
    ],
  });

  return await Packer.toBuffer(doc);
};

let cachedLetterheadBillBodyBuffer = null;
const getLetterheadBillBodyBuffer = async () => {
  if (!cachedLetterheadBillBodyBuffer) {
    cachedLetterheadBillBodyBuffer = await buildLetterheadBillBodyBuffer();
  }
  return cachedLetterheadBillBodyBuffer;
};

/**
 * Build quotation body template specifically for letterhead documents (without repeating company header)
 */
const buildLetterheadQuotationBodyBuffer = async () => {
  const tableBorder = {
    top: { style: BorderStyle.SINGLE, size: 1, color: 'D1D5DB' },
    bottom: { style: BorderStyle.SINGLE, size: 1, color: 'D1D5DB' },
    left: { style: BorderStyle.SINGLE, size: 1, color: 'D1D5DB' },
    right: { style: BorderStyle.SINGLE, size: 1, color: 'D1D5DB' },
  };

  const doc = new Document({
    sections: [
      {
        children: [
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            borders: {
              top: { style: BorderStyle.SINGLE, size: 6, color: '1E40AF' },
              bottom: { style: BorderStyle.SINGLE, size: 6, color: '1E40AF' },
              left: { style: BorderStyle.NONE },
              right: { style: BorderStyle.NONE },
            },
            rows: [
              new TableRow({
                children: [
                  new TableCell({
                    width: { size: 50, type: WidthType.PERCENTAGE },
                    children: [
                      new Paragraph({
                        children: [
                          new TextRun({ text: '{quotationTypeLabel}', bold: true, size: 26, color: '1E40AF' }),
                        ],
                      }),
                      new Paragraph({
                        children: [
                          new TextRun({ text: 'Status: ', bold: true, size: 17 }),
                          new TextRun({ text: '{status}', size: 17, color: '059669' }),
                        ],
                      }),
                    ],
                  }),
                  new TableCell({
                    width: { size: 50, type: WidthType.PERCENTAGE },
                    children: [
                      new Paragraph({
                        alignment: AlignmentType.RIGHT,
                        children: [
                          new TextRun({ text: 'Quotation #: ', bold: true, size: 20 }),
                          new TextRun({ text: '{quotationNumber}', size: 20, bold: true }),
                        ],
                      }),
                      new Paragraph({
                        alignment: AlignmentType.RIGHT,
                        children: [
                          new TextRun({ text: 'Date: ', bold: true, size: 17 }),
                          new TextRun({ text: '{quotationDate}', size: 17 }),
                          new TextRun({ text: '  |  Valid Until: ', bold: true, size: 17 }),
                          new TextRun({ text: '{validUntil}', size: 17 }),
                        ],
                      }),
                    ],
                  }),
                ],
              }),
            ],
          }),

          new Paragraph({ text: '', spacing: { before: 160 } }),

          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            borders: tableBorder,
            rows: [
              new TableRow({
                children: [
                  new TableCell({
                    width: { size: 55, type: WidthType.PERCENTAGE },
                    shading: { fill: 'F8FAFC' },
                    children: [
                      new Paragraph({
                        children: [new TextRun({ text: 'QUOTATION FOR (CLIENT)', bold: true, size: 18, color: '1E3A8A' })],
                      }),
                      new Paragraph({
                        children: [new TextRun({ text: '{clientName}', bold: true, size: 20 })],
                      }),
                      new Paragraph({
                        children: [new TextRun({ text: '{clientAddress}', size: 18, color: '4B5563' })],
                      }),
                      new Paragraph({
                        children: [
                          new TextRun({ text: 'GSTIN: ', bold: true, size: 18 }),
                          new TextRun({ text: '{clientGstin}', size: 18 }),
                          new TextRun({ text: '  |  Contact: ', bold: true, size: 18 }),
                          new TextRun({ text: '{clientPhone}', size: 18 }),
                        ],
                      }),
                    ],
                  }),
                  new TableCell({
                    width: { size: 45, type: WidthType.PERCENTAGE },
                    shading: { fill: 'F8FAFC' },
                    children: [
                      new Paragraph({
                        children: [new TextRun({ text: 'PROJECT / REFERENCE', bold: true, size: 18, color: '1E3A8A' })],
                      }),
                      new Paragraph({
                        children: [new TextRun({ text: '{projectName}', bold: true, size: 20 })],
                      }),
                      new Paragraph({
                        children: [new TextRun({ text: '{description}', size: 18, color: '4B5563' })],
                      }),
                    ],
                  }),
                ],
              }),
            ],
          }),

          new Paragraph({ text: '', spacing: { before: 200 } }),

          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            borders: tableBorder,
            rows: [
              new TableRow({
                tableHeader: true,
                children: [
                  new TableCell({
                    width: { size: 6, type: WidthType.PERCENTAGE },
                    shading: { fill: '1E40AF' },
                    children: [
                      new Paragraph({
                        alignment: AlignmentType.CENTER,
                        children: [new TextRun({ text: '#', bold: true, color: 'FFFFFF', size: 17 })],
                      }),
                    ],
                  }),
                  new TableCell({
                    width: { size: 44, type: WidthType.PERCENTAGE },
                    shading: { fill: '1E40AF' },
                    children: [
                      new Paragraph({
                        children: [new TextRun({ text: 'Description', bold: true, color: 'FFFFFF', size: 17 })],
                      }),
                    ],
                  }),
                  new TableCell({
                    width: { size: 10, type: WidthType.PERCENTAGE },
                    shading: { fill: '1E40AF' },
                    children: [
                      new Paragraph({
                        alignment: AlignmentType.CENTER,
                        children: [new TextRun({ text: 'Qty', bold: true, color: 'FFFFFF', size: 17 })],
                      }),
                    ],
                  }),
                  new TableCell({
                    width: { size: 10, type: WidthType.PERCENTAGE },
                    shading: { fill: '1E40AF' },
                    children: [
                      new Paragraph({
                        alignment: AlignmentType.CENTER,
                        children: [new TextRun({ text: 'Unit', bold: true, color: 'FFFFFF', size: 17 })],
                      }),
                    ],
                  }),
                  new TableCell({
                    width: { size: 14, type: WidthType.PERCENTAGE },
                    shading: { fill: '1E40AF' },
                    children: [
                      new Paragraph({
                        alignment: AlignmentType.RIGHT,
                        children: [new TextRun({ text: 'Rate', bold: true, color: 'FFFFFF', size: 17 })],
                      }),
                    ],
                  }),
                  new TableCell({
                    width: { size: 16, type: WidthType.PERCENTAGE },
                    shading: { fill: '1E40AF' },
                    children: [
                      new Paragraph({
                        alignment: AlignmentType.RIGHT,
                        children: [new TextRun({ text: 'Total', bold: true, color: 'FFFFFF', size: 17 })],
                      }),
                    ],
                  }),
                ],
              }),
              new TableRow({
                children: [
                  new TableCell({
                    children: [
                      new Paragraph({
                        alignment: AlignmentType.CENTER,
                        children: [new TextRun({ text: '{#items}{index}', size: 18 })],
                      }),
                    ],
                  }),
                  new TableCell({
                    children: [
                      new Paragraph({
                        children: [new TextRun({ text: '{description}', size: 18 })],
                      }),
                    ],
                  }),
                  new TableCell({
                    children: [
                      new Paragraph({
                        alignment: AlignmentType.CENTER,
                        children: [new TextRun({ text: '{quantity}', size: 18 })],
                      }),
                    ],
                  }),
                  new TableCell({
                    children: [
                      new Paragraph({
                        alignment: AlignmentType.CENTER,
                        children: [new TextRun({ text: '{unit}', size: 18 })],
                      }),
                    ],
                  }),
                  new TableCell({
                    children: [
                      new Paragraph({
                        alignment: AlignmentType.RIGHT,
                        children: [new TextRun({ text: '{rate}', size: 18 })],
                      }),
                    ],
                  }),
                  new TableCell({
                    children: [
                      new Paragraph({
                        alignment: AlignmentType.RIGHT,
                        children: [new TextRun({ text: '{totalAmount}{/items}', size: 18, bold: true })],
                      }),
                    ],
                  }),
                ],
              }),
            ],
          }),

          new Paragraph({ text: '', spacing: { before: 160 } }),

          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            borders: {
              top: { style: BorderStyle.NONE },
              bottom: { style: BorderStyle.NONE },
              left: { style: BorderStyle.NONE },
              right: { style: BorderStyle.NONE },
            },
            rows: [
              new TableRow({
                children: [
                  new TableCell({
                    width: { size: 55, type: WidthType.PERCENTAGE },
                    children: [
                      new Paragraph({
                        children: [new TextRun({ text: 'Terms & Conditions:', bold: true, size: 18 })],
                      }),
                      new Paragraph({
                        children: [new TextRun({ text: '{termsAndConditions}', size: 16, color: '4B5563' })],
                      }),
                    ],
                  }),
                  new TableCell({
                    width: { size: 45, type: WidthType.PERCENTAGE },
                    children: [
                      new Paragraph({
                        alignment: AlignmentType.RIGHT,
                        children: [
                          new TextRun({ text: 'Subtotal:  ', size: 18 }),
                          new TextRun({ text: '{subtotal}', size: 18, bold: true }),
                        ],
                      }),
                      new Paragraph({
                        alignment: AlignmentType.RIGHT,
                        children: [
                          new TextRun({ text: 'Tax Total:  ', size: 18 }),
                          new TextRun({ text: '{taxTotal}', size: 18, bold: true }),
                        ],
                      }),
                      new Paragraph({
                        alignment: AlignmentType.RIGHT,
                        children: [
                          new TextRun({ text: 'Discount:  ', size: 18 }),
                          new TextRun({ text: '{discountTotal}', size: 18 }),
                        ],
                      }),
                      new Paragraph({
                        alignment: AlignmentType.RIGHT,
                        spacing: { before: 80 },
                        children: [
                          new TextRun({ text: 'Grand Total:  ', bold: true, size: 22, color: '1E40AF' }),
                          new TextRun({ text: '{grandTotal}', bold: true, size: 22, color: '1E40AF' }),
                        ],
                      }),
                    ],
                  }),
                ],
              }),
            ],
          }),

          new Paragraph({ text: '', spacing: { before: 600 } }),
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            borders: {
              top: { style: BorderStyle.NONE },
              bottom: { style: BorderStyle.NONE },
              left: { style: BorderStyle.NONE },
              right: { style: BorderStyle.NONE },
            },
            rows: [
              new TableRow({
                children: [
                  new TableCell({
                    width: { size: 50, type: WidthType.PERCENTAGE },
                    children: [
                      new Paragraph({
                        children: [new TextRun({ text: 'Client Acceptance (Sign & Stamp)', size: 17, color: '6B7280' })],
                      }),
                    ],
                  }),
                  new TableCell({
                    width: { size: 50, type: WidthType.PERCENTAGE },
                    children: [
                      new Paragraph({
                        alignment: AlignmentType.RIGHT,
                        children: [
                          new TextRun({ text: 'For {companyName}', bold: true, size: 17 }),
                        ],
                      }),
                      new Paragraph({
                        alignment: AlignmentType.RIGHT,
                        spacing: { before: 300 },
                        children: [
                          new TextRun({ text: 'Authorized Signatory', size: 17, color: '6B7280' }),
                        ],
                      }),
                    ],
                  }),
                ],
              }),
            ],
          }),
        ],
      },
    ],
  });

  return await Packer.toBuffer(doc);
};

let cachedLetterheadQuotationBodyBuffer = null;
const getLetterheadQuotationBodyBuffer = async () => {
  if (!cachedLetterheadQuotationBodyBuffer) {
    cachedLetterheadQuotationBodyBuffer = await buildLetterheadQuotationBodyBuffer();
  }
  return cachedLetterheadQuotationBodyBuffer;
};

/**
 * Merge generated body content XML into an uploaded letterhead Word document
 */
function mergeBodyIntoTemplate(templateBuffer, renderedBodyBuffer) {
  const bodyZip = new PizZip(renderedBodyBuffer);
  const bodyDocXml = bodyZip.file('word/document.xml').asText();
  const bodyMatch = bodyDocXml.match(/<w:body>([\s\S]*?)<w:sectPr/);
  if (!bodyMatch) {
    return renderedBodyBuffer;
  }
  const bodyContent = bodyMatch[1];

  const tplZip = new PizZip(templateBuffer);
  const tplDocXml = tplZip.file('word/document.xml').asText();
  const mergedDocXml = tplDocXml.replace(/(<w:body>)([\s\S]*?)(<w:sectPr)/, (match, p1, p2, p3) => {
    return p1 + bodyContent + p3;
  });

  tplZip.file('word/document.xml', mergedDocXml);
  return tplZip.generate({
    type: 'nodebuffer',
    compression: 'DEFLATE',
  });
}

/**
 * Format quotation record into viewmodel for Word template rendering
 */
const formatQuotationForDocx = (quotation) => {
  const company = quotation.company || {};
  const client = quotation.client || {};

  // Decode potential tendering or structured quotation metadata in quotation.description
  let cleanDescription = quotation.description || '';
  let quotationType = quotation.quotationType || 'NORMAL';
  let tenderNumber = '-';
  let tenderDepartment = '-';
  let tenderEmdAmount = '-';
  let tenderSubmissionDeadline = '-';
  let docMeta = null;

  if (quotation.description && quotation.description.startsWith('[QUOTATION_DOC:')) {
    const match = quotation.description.match(/^\[QUOTATION_DOC:(.*?)\]\n?([\s\S]*)$/);
    if (match) {
      try {
        docMeta = JSON.parse(match[1]);
        if (docMeta.isTender) {
          quotationType = 'TENDERING';
          tenderNumber = docMeta.tenderNumber || '-';
          tenderDepartment = docMeta.tenderDepartment || '-';
          tenderEmdAmount = docMeta.tenderEmdAmount || '-';
          tenderSubmissionDeadline = docMeta.tenderSubmissionDeadline || '-';
        }
        cleanDescription = match[2] || docMeta.scopeOfWork || '';
      } catch {}
    }
  } else if (quotation.description && quotation.description.startsWith('[TENDER_META:')) {
    const match = quotation.description.match(/^\[TENDER_META:(.*?)\]\n?([\s\S]*)$/);
    if (match) {
      try {
        const meta = JSON.parse(match[1]);
        quotationType = 'TENDERING';
        tenderNumber = meta.tenderNo || '-';
        tenderDepartment = meta.dept || '-';
        tenderEmdAmount = meta.emd || '-';
        tenderSubmissionDeadline = meta.deadline || '-';
        cleanDescription = match[2] || '';
      } catch {
        // fallback
      }
    }
  }

  const companyAddressParts = [
    company.addressLine,
    company.city,
    company.state,
    company.postalCode,
  ].filter(Boolean);

  const clientAddressParts = [
    client.addressLine,
    client.city,
    client.state,
    client.postalCode,
  ].filter(Boolean);

  const items = (quotation.items || []).map((it, idx) => ({
    index: idx + 1,
    description: it.description || '',
    quantity: it.quantity ? String(it.quantity) : '1',
    unit: it.unit || 'JOB',
    rate: formatRupees(it.rate),
    taxRate: it.taxRate ? String(it.taxRate) : '0',
    taxAmount: formatRupees(it.taxAmount),
    totalAmount: formatRupees(it.totalAmount),
  }));

  return {
    quotationType,
    quotationTypeLabel: quotationType === 'TENDERING' ? 'TENDER QUOTATION / BID PROPOSAL' : 'COMMERCIAL QUOTATION',
    isTendering: quotationType === 'TENDERING',
    tenderNumber,
    tenderDepartment,
    tenderEmdAmount,
    tenderSubmissionDeadline,

    companyName: company.companyName || 'FOA Company',
    companyCode: company.companyCode || '-',
    companyGstin: company.gstin || 'Unregistered',
    companyPan: company.pan || 'N/A',
    companyEmail: company.email || '-',
    companyPhone: company.phone || '-',
    companyAddress: companyAddressParts.join(', ') || 'N/A',

    clientName: client.clientName || 'Valued Client',
    clientCode: client.clientCode || '-',
    clientGstin: client.gstin || 'N/A',
    clientEmail: client.email || '-',
    clientPhone: client.phone || '-',
    clientAddress: clientAddressParts.join(', ') || 'N/A',

    quotationNumber: quotation.quotationNumber || 'DRAFT',
    quotationDate: formatDate(quotation.quotationDate),
    validUntil: formatDate(quotation.validUntil),
    projectName: quotation.projectName || 'General Work',
    description: cleanDescription,
    status: quotation.status || 'DRAFT',
    termsAndConditions:
      quotation.termsAndConditions ||
      '1. Quotation is valid for 30 days from date of issue.\n2. Payment terms as agreed in work order.\n3. Taxes are charged as applicable at prevailing rates.',

    subtotal: formatRupees(quotation.subtotal),
    discountTotal: formatRupees(quotation.discountTotal),
    taxTotal: formatRupees(quotation.taxTotal),
    grandTotal: formatRupees(quotation.grandTotal),

    // Multi-page and structured quotation letter fields
    refNo: docMeta?.refNo || quotation.quotationNumber || 'DRAFT',
    toRecipient: docMeta?.toRecipient || (client.clientName ? `To,\n${client.clientName}\n${clientAddressParts.join('\n')}` : ''),
    subject: docMeta?.subject || quotation.projectName || 'General Work Proposal',
    reference: docMeta?.reference || (quotationType === 'TENDERING' ? tenderNumber : '-'),
    salutation: docMeta?.salutation || 'Dear Sir,',
    openingText: docMeta?.openingText || 'With reference to your communication, we are pleased to submit our offer/quotation as detailed below:',
    scopeOfWork: docMeta?.scopeOfWork || (docMeta?.page1Sections?.map(s => `${s.header ? s.header + '\n' : ''}${s.content}`).join('\n\n')) || cleanDescription,
    amountInWords: docMeta?.amountInWords || '',
    conditions: docMeta?.conditions || (docMeta?.page3Sections?.[0]?.content) || quotation.termsAndConditions || '',
    paymentTerms: docMeta?.paymentTerms || (docMeta?.page3Sections?.[1]?.content) || '',
    timeOfCompletion: docMeta?.timeOfCompletion || '40 days',
    closingText: docMeta?.closingText || 'Thanking you and assuring you of our best services at all times.',
    signatoryCompany: docMeta?.signatoryCompany || `For ${company.companyName || 'Company'}`,
    signatoryName: docMeta?.signatoryName || '',
    signatoryDesignation: docMeta?.signatoryDesignation || 'Authorized Signatory',
    signatoryPhone: docMeta?.signatoryPhone || company.phone || '',
    page1Sections: docMeta?.page1Sections || [],
    page2Sections: docMeta?.page2Sections || [],
    page3Sections: docMeta?.page3Sections || [],
    additionalPages: docMeta?.additionalPages || [],

    items,
  };
};

/**
 * Render a quotation using either a custom company template buffer or the default template
 */
const generateQuotationDocx = async (quotation, customTemplateBuffer = null) => {
  const data = formatQuotationForDocx(quotation);

  if (customTemplateBuffer) {
    try {
      const zip = new PizZip(customTemplateBuffer);
      const docXml = zip.file('word/document.xml')?.asText() || '';
      const hasTags = /\{#?items\}|\{quotationNumber\}|\{grandTotal\}/.test(docXml);

      if (hasTags) {
        const doc = new Docxtemplater(zip, {
          paragraphLoop: true,
          linebreaks: true,
          nullGetter: () => '',
        });
        doc.render(data);
        return doc.getZip().generate({
          type: 'nodebuffer',
          compression: 'DEFLATE',
        });
      }

      // Uploaded template is a letterhead without item tables
      const letterheadBodyTemplate = await getLetterheadQuotationBodyBuffer();
      const bodyZip = new PizZip(letterheadBodyTemplate);
      const bodyDoc = new Docxtemplater(bodyZip, {
        paragraphLoop: true,
        linebreaks: true,
        nullGetter: () => '',
      });
      bodyDoc.render(data);
      const renderedBodyBuffer = bodyDoc.getZip().generate({
        type: 'nodebuffer',
        compression: 'DEFLATE',
      });

      return mergeBodyIntoTemplate(customTemplateBuffer, renderedBodyBuffer);
    } catch (err) {
      console.warn('Custom quotation template rendering failed, falling back to default:', err.message);
    }
  }

  const defaultBuffer = await getDefaultTemplateBuffer();
  const zip = new PizZip(defaultBuffer);
  const doc = new Docxtemplater(zip, {
    paragraphLoop: true,
    linebreaks: true,
    nullGetter: () => '',
  });
  doc.render(data);
  return doc.getZip().generate({
    type: 'nodebuffer',
    compression: 'DEFLATE',
  });
};

/**
 * Format bill record into viewmodel for Word template rendering
 */
const formatBillForDocx = (bill) => {
  const company = bill.company || {};
  const client = bill.client || {};

  const companyAddressParts = [
    company.addressLine,
    company.city,
    company.state,
    company.postalCode,
  ].filter(Boolean);

  const clientAddressParts = [
    client.addressLine,
    client.city,
    client.state,
    client.postalCode,
  ].filter(Boolean);

  const items = (bill.billItems || []).map((it, idx) => ({
    index: idx + 1,
    description: it.description || '',
    quantity: it.quantity ? String(it.quantity) : '1',
    unit: 'NOS',
    rate: formatRupees(it.rate),
    taxRate: it.taxRate ? String(it.taxRate) : '0',
    taxAmount: formatRupees(it.taxAmount),
    totalAmount: formatRupees(it.totalAmount),
  }));

  const isJobWise = bill.billType === 'JOB_WISE';

  return {
    invoiceNumber: bill.billNumber || 'DRAFT',
    billNumber: bill.billNumber || 'DRAFT',
    quotationNumber: bill.billNumber || 'DRAFT',
    billDate: formatDate(bill.billDate),
    quotationDate: formatDate(bill.billDate),
    dueDate: formatDate(bill.dueDate),
    validUntil: formatDate(bill.dueDate),
    billType: isJobWise ? 'Job Wise Billing' : 'Direct Cash Billing',
    projectName: bill.project?.projectName || (isJobWise ? 'Project' : 'Direct Cash Counter Sale'),
    jobName: bill.job?.jobName || (isJobWise ? 'Job' : '-'),
    description: bill.job?.jobName
      ? `Job: ${bill.job.jobName}`
      : isJobWise
      ? 'Job Wise Invoice'
      : 'Direct Cash Sale',

    companyName: company.companyName || 'FOA Company',
    companyCode: company.companyCode || '-',
    companyGstin: company.gstin || 'Unregistered',
    companyPan: company.pan || 'N/A',
    companyEmail: company.email || '-',
    companyPhone: company.phone || '-',
    companyAddress: companyAddressParts.join(', ') || 'N/A',

    clientName: client.clientName || 'Counter Customer / Walk-In',
    clientCode: client.clientCode || '-',
    clientGstin: client.gstin || 'N/A',
    clientEmail: client.email || '-',
    clientPhone: client.phone || '-',
    clientAddress: clientAddressParts.join(', ') || 'N/A',

    subtotal: formatRupees(bill.mainAmount),
    mainAmount: formatRupees(bill.mainAmount),
    taxTotal: formatRupees(bill.taxAmount),
    taxAmount: formatRupees(bill.taxAmount),
    discountTotal: '₹0.00',
    grandTotal: formatRupees(bill.totalAmount),
    totalAmount: formatRupees(bill.totalAmount),
    totalReceived: formatRupees(bill.totalReceived),
    outstandingAmount: formatRupees(bill.outstandingAmount),
    paymentStatus: bill.paymentStatus || 'PENDING',
    status: bill.status || 'ISSUED',
    termsAndConditions:
      '1. Payment is due as per agreed terms.\n2. Invoices are subject to applicable taxes under statutory regulations.',

    items,
  };
};

/**
 * Render a bill/invoice using either custom company template buffer or default invoice template
 */
const generateBillDocx = async (bill, customTemplateBuffer = null) => {
  const data = formatBillForDocx(bill);

  if (customTemplateBuffer) {
    try {
      const zip = new PizZip(customTemplateBuffer);
      const docXml = zip.file('word/document.xml')?.asText() || '';
      const hasTags = /\{#?items\}|\{billNumber\}|\{totalAmount\}/.test(docXml);

      if (hasTags) {
        const doc = new Docxtemplater(zip, {
          paragraphLoop: true,
          linebreaks: true,
          nullGetter: () => '',
        });
        doc.render(data);
        return doc.getZip().generate({
          type: 'nodebuffer',
          compression: 'DEFLATE',
        });
      }

      // Uploaded template is a letterhead (header/footer without body item tables)
      const letterheadBodyTemplate = await getLetterheadBillBodyBuffer();
      const bodyZip = new PizZip(letterheadBodyTemplate);
      const bodyDoc = new Docxtemplater(bodyZip, {
        paragraphLoop: true,
        linebreaks: true,
        nullGetter: () => '',
      });
      bodyDoc.render(data);
      const renderedBodyBuffer = bodyDoc.getZip().generate({
        type: 'nodebuffer',
        compression: 'DEFLATE',
      });

      return mergeBodyIntoTemplate(customTemplateBuffer, renderedBodyBuffer);
    } catch (err) {
      console.warn('Custom bill template rendering failed, falling back to default:', err.message);
    }
  }

  // Fallback to system default template
  const defaultBuffer = await getDefaultBillTemplateBuffer();
  const zip = new PizZip(defaultBuffer);
  const doc = new Docxtemplater(zip, {
    paragraphLoop: true,
    linebreaks: true,
    nullGetter: () => '',
  });
  doc.render(data);
  return doc.getZip().generate({
    type: 'nodebuffer',
    compression: 'DEFLATE',
  });
};

/**
 * Build the default professional Word payment receipt starter template buffer
 */
const buildDefaultReceiptTemplateBuffer = async () => {
  const tableBorder = {
    top: { style: BorderStyle.SINGLE, size: 1, color: 'D1D5DB' },
    bottom: { style: BorderStyle.SINGLE, size: 1, color: 'D1D5DB' },
    left: { style: BorderStyle.SINGLE, size: 1, color: 'D1D5DB' },
    right: { style: BorderStyle.SINGLE, size: 1, color: 'D1D5DB' },
  };

  const doc = new Document({
    sections: [
      {
        properties: {
          page: {
            margin: { top: 720, bottom: 720, left: 720, right: 720 },
          },
        },
        children: [
          // Header Table
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            borders: {
              top: { style: BorderStyle.NONE },
              bottom: { style: BorderStyle.SINGLE, size: 8, color: '059669' },
              left: { style: BorderStyle.NONE },
              right: { style: BorderStyle.NONE },
            },
            rows: [
              new TableRow({
                children: [
                  new TableCell({
                    width: { size: 60, type: WidthType.PERCENTAGE },
                    children: [
                      new Paragraph({
                        children: [
                          new TextRun({ text: '{companyName}', bold: true, size: 30, color: '065F46' }),
                        ],
                      }),
                      new Paragraph({
                        children: [new TextRun({ text: '{companyAddress}', size: 18, color: '4B5563' })],
                      }),
                      new Paragraph({
                        children: [
                          new TextRun({ text: 'GSTIN: ', bold: true, size: 18 }),
                          new TextRun({ text: '{companyGstin}', size: 18, color: '374151' }),
                        ],
                      }),
                      new Paragraph({
                        children: [
                          new TextRun({ text: 'Email: ', bold: true, size: 18 }),
                          new TextRun({ text: '{companyEmail}', size: 18, color: '374151' }),
                          new TextRun({ text: '  |  Phone: ', bold: true, size: 18 }),
                          new TextRun({ text: '{companyPhone}', size: 18, color: '374151' }),
                        ],
                      }),
                    ],
                  }),
                  new TableCell({
                    width: { size: 40, type: WidthType.PERCENTAGE },
                    children: [
                      new Paragraph({
                        alignment: AlignmentType.RIGHT,
                        children: [
                          new TextRun({ text: 'PAYMENT RECEIPT', bold: true, size: 30, color: '059669' }),
                        ],
                      }),
                      new Paragraph({
                        alignment: AlignmentType.RIGHT,
                        children: [
                          new TextRun({ text: 'Receipt #: ', bold: true, size: 19 }),
                          new TextRun({ text: '{receiptNumber}', size: 19, bold: true, color: '111827' }),
                        ],
                      }),
                      new Paragraph({
                        alignment: AlignmentType.RIGHT,
                        children: [
                          new TextRun({ text: 'Date: ', bold: true, size: 18 }),
                          new TextRun({ text: '{paymentDate}', size: 18 }),
                        ],
                      }),
                      new Paragraph({
                        alignment: AlignmentType.RIGHT,
                        children: [
                          new TextRun({ text: 'Mode: ', bold: true, size: 18 }),
                          new TextRun({ text: '{paymentMode}', size: 18, color: '059669' }),
                        ],
                      }),
                    ],
                  }),
                ],
              }),
            ],
          }),

          new Paragraph({ text: '', spacing: { before: 200 } }),

          // Client and Invoice Context Table
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            borders: tableBorder,
            rows: [
              new TableRow({
                children: [
                  new TableCell({
                    width: { size: 55, type: WidthType.PERCENTAGE },
                    shading: { fill: 'F8FAFC' },
                    children: [
                      new Paragraph({
                        children: [new TextRun({ text: 'RECEIVED FROM (CLIENT)', bold: true, size: 18, color: '065F46' })],
                      }),
                      new Paragraph({
                        children: [new TextRun({ text: '{clientName}', bold: true, size: 20 })],
                      }),
                      new Paragraph({
                        children: [new TextRun({ text: '{clientAddress}', size: 18, color: '4B5563' })],
                      }),
                      new Paragraph({
                        children: [
                          new TextRun({ text: 'GSTIN: ', bold: true, size: 18 }),
                          new TextRun({ text: '{clientGstin}', size: 18 }),
                          new TextRun({ text: '  |  Contact: ', bold: true, size: 18 }),
                          new TextRun({ text: '{clientPhone}', size: 18 }),
                        ],
                      }),
                    ],
                  }),
                  new TableCell({
                    width: { size: 45, type: WidthType.PERCENTAGE },
                    shading: { fill: 'F8FAFC' },
                    children: [
                      new Paragraph({
                        children: [new TextRun({ text: 'RECORDED AGAINST INVOICE', bold: true, size: 18, color: '065F46' })],
                      }),
                      new Paragraph({
                        children: [new TextRun({ text: '{billNumber}', bold: true, size: 20, color: '1E3A8A' })],
                      }),
                      new Paragraph({
                        children: [new TextRun({ text: '{projectName}', size: 18, color: '4B5563' })],
                      }),
                      new Paragraph({
                        children: [new TextRun({ text: '{jobName}', size: 18, color: '4B5563' })],
                      }),
                    ],
                  }),
                ],
              }),
            ],
          }),

          new Paragraph({ text: '', spacing: { before: 200 } }),

          // Amount Received Box
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            borders: tableBorder,
            rows: [
              new TableRow({
                children: [
                  new TableCell({
                    shading: { fill: 'ECFDF5' },
                    children: [
                      new Paragraph({
                        alignment: AlignmentType.CENTER,
                        children: [
                          new TextRun({ text: 'TOTAL AMOUNT RECEIVED:  ', bold: true, size: 24, color: '065F46' }),
                          new TextRun({ text: '{amount}', bold: true, size: 28, color: '047857' }),
                        ],
                      }),
                    ],
                  }),
                ],
              }),
            ],
          }),

          new Paragraph({ text: '', spacing: { before: 200 } }),

          // Allocation Breakdown Table
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            borders: tableBorder,
            rows: [
              new TableRow({
                tableHeader: true,
                children: [
                  new TableCell({
                    width: { size: 60, type: WidthType.PERCENTAGE },
                    shading: { fill: '059669' },
                    children: [
                      new Paragraph({
                        children: [new TextRun({ text: 'Allocation Component', bold: true, color: 'FFFFFF', size: 18 })],
                      }),
                    ],
                  }),
                  new TableCell({
                    width: { size: 40, type: WidthType.PERCENTAGE },
                    shading: { fill: '059669' },
                    children: [
                      new Paragraph({
                        alignment: AlignmentType.RIGHT,
                        children: [new TextRun({ text: 'Allocated Amount', bold: true, color: 'FFFFFF', size: 18 })],
                      }),
                    ],
                  }),
                ],
              }),
              new TableRow({
                children: [
                  new TableCell({
                    children: [
                      new Paragraph({
                        children: [new TextRun({ text: 'Main (Taxable Base Revenue)', size: 18 })],
                      }),
                    ],
                  }),
                  new TableCell({
                    children: [
                      new Paragraph({
                        alignment: AlignmentType.RIGHT,
                        children: [new TextRun({ text: '{mainAmountAllocated}', size: 18, bold: true })],
                      }),
                    ],
                  }),
                ],
              }),
              new TableRow({
                children: [
                  new TableCell({
                    children: [
                      new Paragraph({
                        children: [new TextRun({ text: 'TAX (GST Statutory Component)', size: 18 })],
                      }),
                    ],
                  }),
                  new TableCell({
                    children: [
                      new Paragraph({
                        alignment: AlignmentType.RIGHT,
                        children: [new TextRun({ text: '{taxAmountAllocated}', size: 18, bold: true, color: '7C3AED' })],
                      }),
                    ],
                  }),
                ],
              }),
            ],
          }),

          new Paragraph({ text: '', spacing: { before: 200 } }),

          // Invoice Balance After Payment
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            borders: tableBorder,
            rows: [
              new TableRow({
                children: [
                  new TableCell({
                    width: { size: 50, type: WidthType.PERCENTAGE },
                    shading: { fill: 'F8FAFC' },
                    children: [
                      new Paragraph({
                        children: [
                          new TextRun({ text: 'Original Invoice Total: ', size: 17 }),
                          new TextRun({ text: '{billTotalAmount}', size: 17, bold: true }),
                        ],
                      }),
                      new Paragraph({
                        children: [
                          new TextRun({ text: 'Total Received to Date: ', size: 17, color: '059669' }),
                          new TextRun({ text: '{billTotalReceived}', size: 17, bold: true, color: '059669' }),
                        ],
                      }),
                      new Paragraph({
                        children: [
                          new TextRun({ text: 'Invoice Status: ', size: 17 }),
                          new TextRun({ text: '{billPaymentStatus}', size: 17, bold: true }),
                        ],
                      }),
                    ],
                  }),
                  new TableCell({
                    width: { size: 50, type: WidthType.PERCENTAGE },
                    shading: { fill: 'F8FAFC' },
                    children: [
                      new Paragraph({
                        alignment: AlignmentType.RIGHT,
                        children: [
                          new TextRun({ text: 'Remaining Balance Due: ', bold: true, size: 18, color: 'DC2626' }),
                          new TextRun({ text: '{billOutstandingAmount}', bold: true, size: 20, color: 'DC2626' }),
                        ],
                      }),
                      new Paragraph({
                        alignment: AlignmentType.RIGHT,
                        children: [
                          new TextRun({ text: 'Ref / UTR: ', size: 16 }),
                          new TextRun({ text: '{transactionReference}', size: 16, bold: true }),
                        ],
                      }),
                    ],
                  }),
                ],
              }),
            ],
          }),

          // Signatory footer
          new Paragraph({ text: '', spacing: { before: 600 } }),
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            borders: {
              top: { style: BorderStyle.NONE },
              bottom: { style: BorderStyle.NONE },
              left: { style: BorderStyle.NONE },
              right: { style: BorderStyle.NONE },
            },
            rows: [
              new TableRow({
                children: [
                  new TableCell({
                    width: { size: 50, type: WidthType.PERCENTAGE },
                    children: [
                      new Paragraph({
                        children: [new TextRun({ text: 'Payer Acknowledgment', size: 17, color: '6B7280' })],
                      }),
                    ],
                  }),
                  new TableCell({
                    width: { size: 50, type: WidthType.PERCENTAGE },
                    children: [
                      new Paragraph({
                        alignment: AlignmentType.RIGHT,
                        children: [
                          new TextRun({ text: 'For {companyName}', bold: true, size: 17 }),
                        ],
                      }),
                      new Paragraph({
                        alignment: AlignmentType.RIGHT,
                        spacing: { before: 300 },
                        children: [
                          new TextRun({ text: 'Authorized Signatory', size: 17, color: '6B7280' }),
                        ],
                      }),
                    ],
                  }),
                ],
              }),
            ],
          }),
        ],
      },
    ],
  });

  return await Packer.toBuffer(doc);
};

let cachedDefaultReceiptBuffer = null;

const getDefaultReceiptTemplateBuffer = async () => {
  if (!cachedDefaultReceiptBuffer) {
    cachedDefaultReceiptBuffer = await buildDefaultReceiptTemplateBuffer();
  }
  return cachedDefaultReceiptBuffer;
};

/**
 * Build payment receipt body template specifically for letterhead documents (without repeating company header)
 */
const buildLetterheadReceiptBodyBuffer = async () => {
  const tableBorder = {
    top: { style: BorderStyle.SINGLE, size: 1, color: 'D1D5DB' },
    bottom: { style: BorderStyle.SINGLE, size: 1, color: 'D1D5DB' },
    left: { style: BorderStyle.SINGLE, size: 1, color: 'D1D5DB' },
    right: { style: BorderStyle.SINGLE, size: 1, color: 'D1D5DB' },
  };

  const doc = new Document({
    sections: [
      {
        children: [
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            borders: {
              top: { style: BorderStyle.SINGLE, size: 6, color: '059669' },
              bottom: { style: BorderStyle.SINGLE, size: 6, color: '059669' },
              left: { style: BorderStyle.NONE },
              right: { style: BorderStyle.NONE },
            },
            rows: [
              new TableRow({
                children: [
                  new TableCell({
                    width: { size: 50, type: WidthType.PERCENTAGE },
                    children: [
                      new Paragraph({
                        children: [
                          new TextRun({ text: 'PAYMENT RECEIPT', bold: true, size: 28, color: '059669' }),
                        ],
                      }),
                      new Paragraph({
                        children: [
                          new TextRun({ text: 'Mode: ', bold: true, size: 17 }),
                          new TextRun({ text: '{paymentMode}', size: 17, color: '059669' }),
                        ],
                      }),
                    ],
                  }),
                  new TableCell({
                    width: { size: 50, type: WidthType.PERCENTAGE },
                    children: [
                      new Paragraph({
                        alignment: AlignmentType.RIGHT,
                        children: [
                          new TextRun({ text: 'Receipt #: ', bold: true, size: 20 }),
                          new TextRun({ text: '{receiptNumber}', size: 20, bold: true, color: '111827' }),
                        ],
                      }),
                      new Paragraph({
                        alignment: AlignmentType.RIGHT,
                        children: [
                          new TextRun({ text: 'Date: ', bold: true, size: 17 }),
                          new TextRun({ text: '{paymentDate}', size: 17 }),
                        ],
                      }),
                    ],
                  }),
                ],
              }),
            ],
          }),

          new Paragraph({ text: '', spacing: { before: 160 } }),

          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            borders: tableBorder,
            rows: [
              new TableRow({
                children: [
                  new TableCell({
                    width: { size: 55, type: WidthType.PERCENTAGE },
                    shading: { fill: 'F8FAFC' },
                    children: [
                      new Paragraph({
                        children: [new TextRun({ text: 'RECEIVED FROM (CLIENT)', bold: true, size: 18, color: '065F46' })],
                      }),
                      new Paragraph({
                        children: [new TextRun({ text: '{clientName}', bold: true, size: 20 })],
                      }),
                      new Paragraph({
                        children: [new TextRun({ text: '{clientAddress}', size: 18, color: '4B5563' })],
                      }),
                      new Paragraph({
                        children: [
                          new TextRun({ text: 'GSTIN: ', bold: true, size: 18 }),
                          new TextRun({ text: '{clientGstin}', size: 18 }),
                          new TextRun({ text: '  |  Contact: ', bold: true, size: 18 }),
                          new TextRun({ text: '{clientPhone}', size: 18 }),
                        ],
                      }),
                    ],
                  }),
                  new TableCell({
                    width: { size: 45, type: WidthType.PERCENTAGE },
                    shading: { fill: 'F8FAFC' },
                    children: [
                      new Paragraph({
                        children: [new TextRun({ text: 'RECORDED AGAINST INVOICE', bold: true, size: 18, color: '065F46' })],
                      }),
                      new Paragraph({
                        children: [new TextRun({ text: '{billNumber}', bold: true, size: 20, color: '1E3A8A' })],
                      }),
                      new Paragraph({
                        children: [new TextRun({ text: '{projectName}', size: 18, color: '4B5563' })],
                      }),
                      new Paragraph({
                        children: [new TextRun({ text: '{jobName}', size: 18, color: '4B5563' })],
                      }),
                    ],
                  }),
                ],
              }),
            ],
          }),

          new Paragraph({ text: '', spacing: { before: 200 } }),

          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            borders: tableBorder,
            rows: [
              new TableRow({
                children: [
                  new TableCell({
                    shading: { fill: 'ECFDF5' },
                    children: [
                      new Paragraph({
                        alignment: AlignmentType.CENTER,
                        children: [
                          new TextRun({ text: 'TOTAL AMOUNT RECEIVED:  ', bold: true, size: 24, color: '065F46' }),
                          new TextRun({ text: '{amount}', bold: true, size: 28, color: '047857' }),
                        ],
                      }),
                    ],
                  }),
                ],
              }),
            ],
          }),

          new Paragraph({ text: '', spacing: { before: 200 } }),

          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            borders: tableBorder,
            rows: [
              new TableRow({
                tableHeader: true,
                children: [
                  new TableCell({
                    width: { size: 60, type: WidthType.PERCENTAGE },
                    shading: { fill: '059669' },
                    children: [
                      new Paragraph({
                        children: [new TextRun({ text: 'Allocation Component', bold: true, color: 'FFFFFF', size: 18 })],
                      }),
                    ],
                  }),
                  new TableCell({
                    width: { size: 40, type: WidthType.PERCENTAGE },
                    shading: { fill: '059669' },
                    children: [
                      new Paragraph({
                        alignment: AlignmentType.RIGHT,
                        children: [new TextRun({ text: 'Allocated Amount', bold: true, color: 'FFFFFF', size: 18 })],
                      }),
                    ],
                  }),
                ],
              }),
              new TableRow({
                children: [
                  new TableCell({
                    children: [
                      new Paragraph({
                        children: [new TextRun({ text: 'Main (Taxable Base Revenue)', size: 18 })],
                      }),
                    ],
                  }),
                  new TableCell({
                    children: [
                      new Paragraph({
                        alignment: AlignmentType.RIGHT,
                        children: [new TextRun({ text: '{mainAmountAllocated}', size: 18, bold: true })],
                      }),
                    ],
                  }),
                ],
              }),
              new TableRow({
                children: [
                  new TableCell({
                    children: [
                      new Paragraph({
                        children: [new TextRun({ text: 'TAX (GST Statutory Component)', size: 18 })],
                      }),
                    ],
                  }),
                  new TableCell({
                    children: [
                      new Paragraph({
                        alignment: AlignmentType.RIGHT,
                        children: [new TextRun({ text: '{taxAmountAllocated}', size: 18, bold: true, color: '7C3AED' })],
                      }),
                    ],
                  }),
                ],
              }),
            ],
          }),

          new Paragraph({ text: '', spacing: { before: 200 } }),

          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            borders: tableBorder,
            rows: [
              new TableRow({
                children: [
                  new TableCell({
                    width: { size: 50, type: WidthType.PERCENTAGE },
                    shading: { fill: 'F8FAFC' },
                    children: [
                      new Paragraph({
                        children: [
                          new TextRun({ text: 'Original Invoice Total: ', size: 17 }),
                          new TextRun({ text: '{billTotalAmount}', size: 17, bold: true }),
                        ],
                      }),
                      new Paragraph({
                        children: [
                          new TextRun({ text: 'Total Received to Date: ', size: 17, color: '059669' }),
                          new TextRun({ text: '{billTotalReceived}', size: 17, bold: true, color: '059669' }),
                        ],
                      }),
                      new Paragraph({
                        children: [
                          new TextRun({ text: 'Invoice Status: ', size: 17 }),
                          new TextRun({ text: '{billPaymentStatus}', size: 17, bold: true }),
                        ],
                      }),
                    ],
                  }),
                  new TableCell({
                    width: { size: 50, type: WidthType.PERCENTAGE },
                    shading: { fill: 'F8FAFC' },
                    children: [
                      new Paragraph({
                        alignment: AlignmentType.RIGHT,
                        children: [
                          new TextRun({ text: 'Remaining Balance Due: ', bold: true, size: 18, color: 'DC2626' }),
                          new TextRun({ text: '{billOutstandingAmount}', bold: true, size: 20, color: 'DC2626' }),
                        ],
                      }),
                      new Paragraph({
                        alignment: AlignmentType.RIGHT,
                        children: [
                          new TextRun({ text: 'Ref / UTR: ', size: 16 }),
                          new TextRun({ text: '{transactionReference}', size: 16, bold: true }),
                        ],
                      }),
                    ],
                  }),
                ],
              }),
            ],
          }),

          // Signatory footer
          new Paragraph({ text: '', spacing: { before: 600 } }),
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            borders: {
              top: { style: BorderStyle.NONE },
              bottom: { style: BorderStyle.NONE },
              left: { style: BorderStyle.NONE },
              right: { style: BorderStyle.NONE },
            },
            rows: [
              new TableRow({
                children: [
                  new TableCell({
                    width: { size: 50, type: WidthType.PERCENTAGE },
                    children: [
                      new Paragraph({
                        children: [new TextRun({ text: 'Payer Acknowledgment', size: 17, color: '6B7280' })],
                      }),
                    ],
                  }),
                  new TableCell({
                    width: { size: 50, type: WidthType.PERCENTAGE },
                    children: [
                      new Paragraph({
                        alignment: AlignmentType.RIGHT,
                        children: [
                          new TextRun({ text: 'For {companyName}', bold: true, size: 17 }),
                        ],
                      }),
                      new Paragraph({
                        alignment: AlignmentType.RIGHT,
                        spacing: { before: 300 },
                        children: [
                          new TextRun({ text: 'Authorized Signatory', size: 17, color: '6B7280' }),
                        ],
                      }),
                    ],
                  }),
                ],
              }),
            ],
          }),
        ],
      },
    ],
  });

  return await Packer.toBuffer(doc);
};

let cachedLetterheadReceiptBodyBuffer = null;
const getLetterheadReceiptBodyBuffer = async () => {
  if (!cachedLetterheadReceiptBodyBuffer) {
    cachedLetterheadReceiptBodyBuffer = await buildLetterheadReceiptBodyBuffer();
  }
  return cachedLetterheadReceiptBodyBuffer;
};

/**
 * Format payment record into viewmodel for Word template rendering
 */
const formatPaymentForDocx = (payment) => {
  const bill = payment.bill || {};
  const client = bill.client || {};
  const company = payment.company || bill.company || {};
  const allocation = payment.paymentAllocations?.[0] || {};

  const companyAddressParts = [
    company.addressLine,
    company.city,
    company.state,
    company.postalCode,
  ].filter(Boolean);

  const clientAddressParts = [
    client.billingAddress,
    client.city,
    client.state,
    client.postalCode,
  ].filter(Boolean);

  const mainAllocated = allocation.mainAmountAllocated ?? (payment.amount ? Number(payment.amount) : 0);
  const taxAllocated = allocation.taxAmountAllocated ?? 0;

  return {
    receiptNumber: payment.paymentNumber || 'REC-DRAFT',
    paymentNumber: payment.paymentNumber || 'REC-DRAFT',
    paymentDate: formatDate(payment.paymentDate),
    paymentMode: payment.paymentMode || 'BANK',
    transactionReference: payment.transactionReference || 'N/A',
    status: payment.status || 'APPROVED',
    remarks: payment.remarks || '',

    amount: formatRupees(payment.amount),
    mainAmountAllocated: formatRupees(mainAllocated),
    taxAmountAllocated: formatRupees(taxAllocated),

    companyName: company.companyName || 'FOA Company',
    companyCode: company.companyCode || '-',
    companyGstin: company.gstin || 'Unregistered',
    companyPan: company.pan || 'N/A',
    companyEmail: company.email || '-',
    companyPhone: company.phone || '-',
    companyAddress: companyAddressParts.join(', ') || 'N/A',

    clientName: client.clientName || 'Counter Customer / Walk-In',
    clientCode: client.clientCode || '-',
    clientGstin: client.gstin || 'N/A',
    clientEmail: client.email || '-',
    clientPhone: client.phone || '-',
    clientAddress: clientAddressParts.join(', ') || 'N/A',

    billNumber: bill.billNumber || 'Direct Payment',
    billType: bill.billType === 'JOB_WISE' ? 'Job Wise Billing' : 'Direct Cash Sale',
    billDate: formatDate(bill.billDate),
    projectName: bill.project?.projectName || (bill.billType === 'JOB_WISE' ? 'Project' : 'Direct Cash Counter Sale'),
    jobName: bill.job?.jobName || (bill.billType === 'JOB_WISE' ? 'Job' : '-'),

    billTotalAmount: formatRupees(bill.totalAmount),
    billTotalReceived: formatRupees(bill.totalReceived),
    billOutstandingAmount: formatRupees(bill.outstandingAmount),
    billPaymentStatus: bill.paymentStatus || 'PARTIALLY_PAID',
    receivedByName: payment.receiver?.name || 'Authorized Staff',
  };
};

/**
 * Render a payment receipt using either custom company receipt template buffer or default receipt template
 */
const generatePaymentDocx = async (payment, customTemplateBuffer = null) => {
  const data = formatPaymentForDocx(payment);

  if (customTemplateBuffer) {
    try {
      const zip = new PizZip(customTemplateBuffer);
      const docXml = zip.file('word/document.xml')?.asText() || '';
      const hasTags = /\{#?allocations\}|\{receiptNumber\}|\{paymentNumber\}|\{amount\}/.test(docXml);

      if (hasTags) {
        const doc = new Docxtemplater(zip, {
          paragraphLoop: true,
          linebreaks: true,
          nullGetter: () => '',
        });
        doc.render(data);
        return doc.getZip().generate({
          type: 'nodebuffer',
          compression: 'DEFLATE',
        });
      }

      // Uploaded template is a letterhead without body tables
      const letterheadBodyTemplate = await getLetterheadReceiptBodyBuffer();
      const bodyZip = new PizZip(letterheadBodyTemplate);
      const bodyDoc = new Docxtemplater(bodyZip, {
        paragraphLoop: true,
        linebreaks: true,
        nullGetter: () => '',
      });
      bodyDoc.render(data);
      const renderedBodyBuffer = bodyDoc.getZip().generate({
        type: 'nodebuffer',
        compression: 'DEFLATE',
      });

      return mergeBodyIntoTemplate(customTemplateBuffer, renderedBodyBuffer);
    } catch (err) {
      console.warn('Custom receipt template rendering failed, falling back to default:', err.message);
    }
  }

  // Fallback to system default template
  const defaultBuffer = await getDefaultReceiptTemplateBuffer();
  const zip = new PizZip(defaultBuffer);
  const doc = new Docxtemplater(zip, {
    paragraphLoop: true,
    linebreaks: true,
    nullGetter: () => '',
  });
  doc.render(data);
  return doc.getZip().generate({
    type: 'nodebuffer',
    compression: 'DEFLATE',
  });
};

// ============================================================
// OFFER LETTER & JOINING LETTER WORD (.DOCX) TEMPLATES
// ============================================================

const buildDefaultHrLetterBuffer = async (kind = 'OFFER', letterheadOnly = false) => {
  const isOffer = kind === 'OFFER';
  const accentColor = isOffer ? '1E40AF' : '065F46';
  const titleText = isOffer ? 'OFFER OF EMPLOYMENT' : 'APPOINTMENT & JOINING LETTER';
  const tableBorder = {
    top: { style: BorderStyle.SINGLE, size: 1, color: 'D1D5DB' },
    bottom: { style: BorderStyle.SINGLE, size: 1, color: 'D1D5DB' },
    left: { style: BorderStyle.SINGLE, size: 1, color: 'D1D5DB' },
    right: { style: BorderStyle.SINGLE, size: 1, color: 'D1D5DB' },
  };

  const children = [];

  if (!letterheadOnly) {
    children.push(
      new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        borders: {
          top: { style: BorderStyle.NONE },
          bottom: { style: BorderStyle.SINGLE, size: 8, color: accentColor },
          left: { style: BorderStyle.NONE },
          right: { style: BorderStyle.NONE },
        },
        rows: [
          new TableRow({
            children: [
              new TableCell({
                width: { size: 60, type: WidthType.PERCENTAGE },
                children: [
                  new Paragraph({
                    children: [new TextRun({ text: '{companyName}', bold: true, size: 28, color: accentColor })],
                  }),
                  new Paragraph({
                    children: [new TextRun({ text: '{companyAddress}', size: 17, color: '4B5563' })],
                  }),
                  new Paragraph({
                    children: [
                      new TextRun({ text: 'Email: ', bold: true, size: 17 }),
                      new TextRun({ text: '{companyEmail}', size: 17, color: '374151' }),
                      new TextRun({ text: '  |  Phone: ', bold: true, size: 17 }),
                      new TextRun({ text: '{companyPhone}', size: 17, color: '374151' }),
                    ],
                  }),
                ],
              }),
              new TableCell({
                width: { size: 40, type: WidthType.PERCENTAGE },
                children: [
                  new Paragraph({
                    alignment: AlignmentType.RIGHT,
                    children: [new TextRun({ text: titleText, bold: true, size: 26, color: accentColor })],
                  }),
                  new Paragraph({
                    alignment: AlignmentType.RIGHT,
                    children: [
                      new TextRun({ text: 'Ref: ', bold: true, size: 18 }),
                      new TextRun({ text: '{refNo}', size: 18, bold: true }),
                    ],
                  }),
                  new Paragraph({
                    alignment: AlignmentType.RIGHT,
                    children: [
                      new TextRun({ text: 'Date: ', bold: true, size: 18 }),
                      new TextRun({ text: '{documentDate}', size: 18 }),
                    ],
                  }),
                ],
              }),
            ],
          }),
        ],
      }),
      new Paragraph({ text: '', spacing: { after: 120 } })
    );
  } else {
    children.push(
      new Paragraph({
        alignment: AlignmentType.RIGHT,
        children: [
          new TextRun({ text: titleText, bold: true, size: 24, color: accentColor }),
        ],
      }),
      new Paragraph({
        children: [
          new TextRun({ text: 'Ref: {refNo}', bold: true, size: 18 }),
          new TextRun({ text: '    Date: {documentDate}', size: 18 }),
        ],
        spacing: { after: 160 },
      })
    );
  }

  children.push(
    new Paragraph({
      children: [
        new TextRun({ text: 'Format: ', bold: true, size: 17, color: '6B7280' }),
        new TextRun({ text: '{formatLabel}', size: 17, color: '6B7280' }),
      ],
      spacing: { after: 120 },
    }),
    new Paragraph({
      children: [new TextRun({ text: 'To,', bold: true, size: 20 })],
    }),
    new Paragraph({
      children: [new TextRun({ text: '{recipientName}', bold: true, size: 21 })],
    }),
    new Paragraph({
      children: [new TextRun({ text: '{recipientEmail}  |  {recipientPhone}', size: 18, color: '4B5563' })],
    }),
    new Paragraph({
      children: [new TextRun({ text: '{recipientAddress}', size: 18, color: '4B5563' })],
      spacing: { after: 160 },
    }),
    new Paragraph({
      children: [
        new TextRun({ text: 'Subject: ', bold: true, size: 20 }),
        new TextRun({ text: '{subject}', bold: true, size: 20, color: accentColor }),
      ],
      spacing: { after: 160 },
    }),
    new Paragraph({
      children: [new TextRun({ text: '{salutation}', bold: true, size: 20 })],
      spacing: { after: 100 },
    }),
    new Paragraph({
      children: [new TextRun({ text: '{openingText}', size: 19 })],
      spacing: { after: 180 },
    }),
    // Key Employment Summary Table
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      borders: tableBorder,
      rows: [
        new TableRow({
          children: [
            new TableCell({
              width: { size: 50, type: WidthType.PERCENTAGE },
              children: [
                new Paragraph({
                  children: [
                    new TextRun({ text: 'Designation: ', bold: true, size: 18 }),
                    new TextRun({ text: '{designation}', size: 18 }),
                  ],
                }),
                new Paragraph({
                  children: [
                    new TextRun({ text: 'Department: ', bold: true, size: 18 }),
                    new TextRun({ text: '{departmentName}', size: 18 }),
                  ],
                }),
                new Paragraph({
                  children: [
                    new TextRun({ text: 'Work Location: ', bold: true, size: 18 }),
                    new TextRun({ text: '{workLocation}', size: 18 }),
                  ],
                }),
              ],
            }),
            new TableCell({
              width: { size: 50, type: WidthType.PERCENTAGE },
              children: [
                new Paragraph({
                  children: [
                    new TextRun({ text: 'Joining Date: ', bold: true, size: 18 }),
                    new TextRun({ text: '{joiningDate}', size: 18 }),
                  ],
                }),
                new Paragraph({
                  children: [
                    new TextRun({ text: 'Annual CTC: ', bold: true, size: 18 }),
                    new TextRun({ text: '{salaryCtc}', bold: true, size: 18, color: accentColor }),
                  ],
                }),
                new Paragraph({
                  children: [
                    new TextRun({ text: isOffer ? 'Employment Type: ' : 'Employee Code: ', bold: true, size: 18 }),
                    new TextRun({ text: isOffer ? '{employmentType}' : '{employeeCode}', size: 18 }),
                  ],
                }),
              ],
            }),
          ],
        }),
      ],
    }),
    new Paragraph({ text: '', spacing: { after: 160 } }),
    // Page 1 Dynamic Sections
    new Paragraph({
      children: [new TextRun({ text: '{#page1Sections}', size: 1 })],
    }),
    new Paragraph({
      children: [new TextRun({ text: '{header}', bold: true, size: 20, color: accentColor })],
      spacing: { before: 100, after: 40 },
    }),
    new Paragraph({
      children: [new TextRun({ text: '{content}', size: 18 })],
      spacing: { after: 120 },
    }),
    new Paragraph({
      children: [new TextRun({ text: '{/page1Sections}', size: 1 })],
    }),
    // Compensation Breakdown Table
    new Paragraph({
      heading: HeadingLevel.HEADING_3,
      children: [new TextRun({ text: 'Compensation Structure', bold: true, size: 22, color: accentColor })],
      spacing: { before: 160, after: 80 },
    }),
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      borders: tableBorder,
      rows: [
        new TableRow({
          children: [
            new TableCell({
              width: { size: 10, type: WidthType.PERCENTAGE },
              children: [new Paragraph({ children: [new TextRun({ text: '#', bold: true, size: 18 })] })],
            }),
            new TableCell({
              width: { size: 46, type: WidthType.PERCENTAGE },
              children: [new Paragraph({ children: [new TextRun({ text: 'Component', bold: true, size: 18 })] })],
            }),
            new TableCell({
              width: { size: 22, type: WidthType.PERCENTAGE },
              children: [new Paragraph({ alignment: AlignmentType.RIGHT, children: [new TextRun({ text: 'Monthly', bold: true, size: 18 })] })],
            }),
            new TableCell({
              width: { size: 22, type: WidthType.PERCENTAGE },
              children: [new Paragraph({ alignment: AlignmentType.RIGHT, children: [new TextRun({ text: 'Annual', bold: true, size: 18 })] })],
            }),
          ],
        }),
        new TableRow({
          children: [
            new TableCell({
              children: [new Paragraph({ children: [new TextRun({ text: '{#compensationItems}{index}', size: 18 })] })],
            }),
            new TableCell({
              children: [new Paragraph({ children: [new TextRun({ text: '{component}', size: 18 })] })],
            }),
            new TableCell({
              children: [new Paragraph({ alignment: AlignmentType.RIGHT, children: [new TextRun({ text: '{monthlyAmount}', size: 18 })] })],
            }),
            new TableCell({
              children: [new Paragraph({ alignment: AlignmentType.RIGHT, children: [new TextRun({ text: '{annualAmount}{/compensationItems}', size: 18 })] })],
            }),
          ],
        }),
      ],
    }),
    new Paragraph({
      children: [
        new TextRun({ text: 'Total Annual CTC: ', bold: true, size: 19 }),
        new TextRun({ text: '{salaryCtc}', bold: true, size: 19, color: accentColor }),
        new TextRun({ text: '  ({amountInWords})', size: 18, color: '4B5563' }),
      ],
      spacing: { before: 100, after: 180 },
    }),
    // Page 2 Dynamic Sections
    new Paragraph({
      children: [new TextRun({ text: '{#page2Sections}', size: 1 })],
    }),
    new Paragraph({
      children: [new TextRun({ text: '{header}', bold: true, size: 20, color: accentColor })],
      spacing: { before: 100, after: 40 },
    }),
    new Paragraph({
      children: [new TextRun({ text: '{content}', size: 18 })],
      spacing: { after: 120 },
    }),
    new Paragraph({
      children: [new TextRun({ text: '{/page2Sections}', size: 1 })],
    }),
    // Additional Pages / Annexures
    new Paragraph({
      children: [new TextRun({ text: '{#additionalPages}', size: 1 })],
    }),
    new Paragraph({
      children: [new TextRun({ text: '{title}', bold: true, size: 21, color: accentColor })],
      spacing: { before: 140, after: 60 },
    }),
    new Paragraph({
      children: [new TextRun({ text: '{content}', size: 18 })],
      spacing: { after: 120 },
    }),
    new Paragraph({
      children: [new TextRun({ text: '{/additionalPages}', size: 1 })],
    }),
    // Closing & Signatures
    new Paragraph({
      children: [new TextRun({ text: '{closingText}', italics: true, size: 18 })],
      spacing: { before: 180, after: 240 },
    }),
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      borders: {
        top: { style: BorderStyle.NONE },
        bottom: { style: BorderStyle.NONE },
        left: { style: BorderStyle.NONE },
        right: { style: BorderStyle.NONE },
      },
      rows: [
        new TableRow({
          children: [
            new TableCell({
              width: { size: 50, type: WidthType.PERCENTAGE },
              children: [
                new Paragraph({ children: [new TextRun({ text: '{signatoryCompany}', bold: true, size: 19 })] }),
                new Paragraph({ text: '', spacing: { after: 320 } }),
                new Paragraph({ children: [new TextRun({ text: '{signatoryName}', bold: true, size: 18 })] }),
                new Paragraph({ children: [new TextRun({ text: '{signatoryDesignation}', size: 17, color: '4B5563' })] }),
              ],
            }),
            new TableCell({
              width: { size: 50, type: WidthType.PERCENTAGE },
              children: [
                new Paragraph({
                  alignment: AlignmentType.RIGHT,
                  children: [new TextRun({ text: isOffer ? 'Candidate Acceptance' : 'Employee Acknowledgement', bold: true, size: 19 })],
                }),
                new Paragraph({ text: '', spacing: { after: 320 } }),
                new Paragraph({
                  alignment: AlignmentType.RIGHT,
                  children: [new TextRun({ text: '{recipientName}', bold: true, size: 18 })],
                }),
                new Paragraph({
                  alignment: AlignmentType.RIGHT,
                  children: [new TextRun({ text: 'Signature & Date', size: 17, color: '4B5563' })],
                }),
              ],
            }),
          ],
        }),
      ],
    })
  );

  const doc = new Document({
    sections: [
      {
        properties: { page: { margin: { top: 720, bottom: 720, left: 720, right: 720 } } },
        children,
      },
    ],
  });

  return Packer.toBuffer(doc);
};

const getDefaultOfferTemplateBuffer = () => buildDefaultHrLetterBuffer('OFFER', false);
const getDefaultJoiningTemplateBuffer = () => buildDefaultHrLetterBuffer('JOINING', false);

const formatHrLetterForDocx = (record, kind = 'OFFER') => {
  const isOffer = kind === 'OFFER';
  const company = record.company || {};
  const docMeta = record.documentData && typeof record.documentData === 'object' ? record.documentData : {};
  const companyAddressParts = [
    company.addressLine,
    company.city,
    company.state,
    company.postalCode,
    company.country,
  ].filter(Boolean);

  const compItemsRaw = Array.isArray(docMeta.compensationItems) && docMeta.compensationItems.length > 0
    ? docMeta.compensationItems
    : [
        {
          component: 'Total Annual Compensation (CTC)',
          annualAmount: Number(record.salaryCtc || 0) / 100,
        },
      ];

  const compensationItems = compItemsRaw.map((it, idx) => {
    const annual = Number(it.annualAmount ?? (Number(it.monthlyAmount || 0) * 12)) || 0;
    const monthly = Number(it.monthlyAmount ?? (annual / 12)) || 0;
    return {
      index: idx + 1,
      component: it.component || 'Component',
      monthlyAmount: `₹ ${monthly.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
      annualAmount: `₹ ${annual.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
    };
  });

  const page1Sections = Array.isArray(docMeta.page1Sections) && docMeta.page1Sections.length > 0
    ? docMeta.page1Sections
    : record.termsAndConditions
      ? [{ header: 'Terms & Conditions:', content: record.termsAndConditions }]
      : [];

  const page2Sections = Array.isArray(docMeta.page2Sections) ? docMeta.page2Sections : [];
  const additionalPages = Array.isArray(docMeta.additionalPages) ? docMeta.additionalPages : [];

  const recipientName = isOffer ? record.candidateName : record.employeeName;
  const recipientEmail = isOffer ? record.candidateEmail : record.employeeEmail;
  const recipientPhone = isOffer ? (record.candidatePhone || '-') : '-';
  const recipientAddress = isOffer ? (record.candidateAddress || '') : '';
  const refNo = docMeta.refNo || (isOffer ? record.offerNumber : record.letterNumber) || '-';

  return {
    refNo,
    offerNumber: record.offerNumber || refNo,
    letterNumber: record.letterNumber || refNo,
    documentDate: formatDate(isOffer ? record.offerDate : (record.issuedAt || record.createdAt)),
    formatLabel: record.formatType || docMeta.formatType || 'STANDARD',
    companyName: company.companyName || record.organization?.name || 'FOA Company',
    companyAddress: companyAddressParts.join(', ') || 'Company Address',
    companyEmail: company.email || '-',
    companyPhone: company.phone || '-',
    recipientName: recipientName || '',
    recipientEmail: recipientEmail || '',
    recipientPhone,
    recipientAddress,
    subject:
      docMeta.subject ||
      (isOffer
        ? `Offer of Employment for ${record.designation}`
        : `Confirmation of Joining – ${record.designation}`),
    salutation: docMeta.salutation || `Dear ${recipientName || 'Candidate'},`,
    openingText:
      docMeta.openingText ||
      (isOffer
        ? `We are pleased to extend an offer of employment for the position of ${record.designation} at ${company.companyName || 'our company'}.`
        : `Welcome to ${company.companyName || 'our company'}! We are delighted to confirm your joining as ${record.designation}.`),
    designation: record.designation || '',
    departmentName: record.department?.departmentName || 'General',
    workLocation: record.workLocation || 'Head Office',
    joiningDate: formatDate(record.joiningDate),
    salaryCtc: formatRupees(record.salaryCtc),
    amountInWords: docMeta.amountInWords || '',
    employmentType: String(record.employmentType || 'FULL_TIME').replace('_', ' '),
    employeeCode: record.employeeCode || '-',
    reportingManager: record.reportingManager || 'Assigned Manager',
    probationMonths: String(record.probationMonths ?? 6),
    closingText: docMeta.closingText || 'We look forward to a long and mutually rewarding association.',
    signatoryCompany: docMeta.signatoryCompany || `For ${company.companyName || 'Company'}`,
    signatoryName: docMeta.signatoryName || 'Authorized Signatory',
    signatoryDesignation: docMeta.signatoryDesignation || 'Human Resources',
    compensationItems,
    page1Sections,
    page2Sections,
    additionalPages,
  };
};

const generateHrLetterDocx = async (record, kind = 'OFFER', customTemplateBuffer = null) => {
  const data = formatHrLetterForDocx(record, kind);
  const tagRegex = kind === 'OFFER'
    ? /\{#?compensationItems\}|\{offerNumber\}|\{recipientName\}|\{candidateName\}/
    : /\{#?compensationItems\}|\{letterNumber\}|\{recipientName\}|\{employeeCode\}/;

  if (customTemplateBuffer) {
    try {
      const zip = new PizZip(customTemplateBuffer);
      const docXml = zip.file('word/document.xml')?.asText() || '';
      if (tagRegex.test(docXml)) {
        const doc = new Docxtemplater(zip, {
          paragraphLoop: true,
          linebreaks: true,
          nullGetter: () => '',
        });
        doc.render({ ...data, candidateName: data.recipientName, employeeName: data.recipientName });
        return doc.getZip().generate({ type: 'nodebuffer', compression: 'DEFLATE' });
      }

      const bodyBuffer = await buildDefaultHrLetterBuffer(kind, true);
      const bodyZip = new PizZip(bodyBuffer);
      const bodyDoc = new Docxtemplater(bodyZip, {
        paragraphLoop: true,
        linebreaks: true,
        nullGetter: () => '',
      });
      bodyDoc.render({ ...data, candidateName: data.recipientName, employeeName: data.recipientName });
      const renderedBodyBuffer = bodyDoc.getZip().generate({
        type: 'nodebuffer',
        compression: 'DEFLATE',
      });
      return mergeBodyIntoTemplate(customTemplateBuffer, renderedBodyBuffer);
    } catch (err) {
      console.warn(`Custom ${kind} template rendering failed, falling back to default:`, err.message);
    }
  }

  const defaultBuffer = await buildDefaultHrLetterBuffer(kind, false);
  const zip = new PizZip(defaultBuffer);
  const doc = new Docxtemplater(zip, {
    paragraphLoop: true,
    linebreaks: true,
    nullGetter: () => '',
  });
  doc.render({ ...data, candidateName: data.recipientName, employeeName: data.recipientName });
  return doc.getZip().generate({
    type: 'nodebuffer',
    compression: 'DEFLATE',
  });
};

const generateOfferDocx = (offer, customTemplateBuffer = null) =>
  generateHrLetterDocx(offer, 'OFFER', customTemplateBuffer);

const generateJoiningDocx = (letter, customTemplateBuffer = null) =>
  generateHrLetterDocx(letter, 'JOINING', customTemplateBuffer);

module.exports = {
  buildDefaultTemplateBuffer,
  getDefaultTemplateBuffer,
  buildDefaultBillTemplateBuffer,
  getDefaultBillTemplateBuffer,
  buildDefaultReceiptTemplateBuffer,
  getDefaultReceiptTemplateBuffer,
  getDefaultOfferTemplateBuffer,
  getDefaultJoiningTemplateBuffer,
  formatQuotationForDocx,
  generateQuotationDocx,
  formatBillForDocx,
  generateBillDocx,
  formatPaymentForDocx,
  generatePaymentDocx,
  formatHrLetterForDocx,
  generateOfferDocx,
  generateJoiningDocx,
  formatRupees,
  formatDate,
};

