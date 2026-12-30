const PDFDocument = require('pdfkit');
const { extractQuotationMetadata } = require('../utils/quotation-meta');

/**
 * Format paise to Indian Rupees formatted string
 */
const formatRupees = (paise) => {
  if (!paise && paise !== 0) return '₹0.00';
  const num = Number(paise) / 100;
  return `INR ${num.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
};

/**
 * Generate PDF Invoice / Bill
 */
const generateBillPDF = (bill, templateAssets = null) => {
  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({ margin: 40, size: 'A4' });
      const buffers = [];
      doc.on('data', (buffer) => buffers.push(buffer));
      doc.on('end', () => resolve(Buffer.concat(buffers)));

      let y = 30;
      const hasImageHeader = Boolean(templateAssets && templateAssets.headerBuffer);
      const hasTextHeader = Boolean(templateAssets && templateAssets.headerParagraphs && templateAssets.headerParagraphs.length > 0);
      const hasCustomHeader = hasImageHeader || hasTextHeader;

      // Render Uploaded Letterhead Header if present (Image or Formatted Text)
      if (hasImageHeader) {
        try {
          doc.image(templateAssets.headerBuffer, 40, 20, { width: 515 });
          y = 145; // Start content below the letterhead header graphic
        } catch {
          y = 30;
        }
      } else if (hasTextHeader) {
        // Render Custom Uploaded Text Letterhead Header
        templateAssets.headerParagraphs.forEach((p, idx) => {
          const isFirst = idx === 0;
          const text = p.fullText || '';
          const align = p.align === 'center' ? 'center' : p.align === 'right' ? 'right' : 'left';
          const color = p.runs?.[0]?.color || (isFirst ? '#193758' : '#334155');
          const fontSize = isFirst ? 16 : 9;
          const font = (isFirst || p.runs?.some((r) => r.isBold)) ? 'Helvetica-Bold' : 'Helvetica';

          doc.fillColor(color).fontSize(fontSize).font(font).text(text, 40, y, { width: 515, align });
          y += isFirst ? 20 : 13;
        });

        y += 6;
        doc.moveTo(40, y).lineTo(555, y).strokeColor('#1e40af').lineWidth(1.5).stroke();
        y += 10;
      }

      if (!hasCustomHeader) {
        // Standard typography header (System Default Format)
        doc.fillColor('#1e40af').fontSize(22).font('Helvetica-Bold').text('TAX INVOICE', 40, y);
        doc.fillColor('#64748b').fontSize(8.5).font('Helvetica').text('Original for Recipient', 40, y + 26);

        // Company Info (Right)
        doc.fillColor('#0f172a').fontSize(12).font('Helvetica-Bold')
          .text(bill.company?.companyName || 'FOA ERP Tenant', 350, y, { align: 'right' });
        doc.fillColor('#475569').fontSize(8.5).font('Helvetica')
          .text(`GSTIN: ${bill.company?.gstin || 'Unregistered'}`, 350, y + 16, { align: 'right' })
          .text(`Code: ${bill.company?.companyCode || '-'}`, 350, y + 28, { align: 'right' })
          .text(`Date: ${new Date(bill.billDate).toLocaleDateString('en-IN')}`, 350, y + 40, { align: 'right' });

        y += 58;
        doc.moveTo(40, y).lineTo(555, y).strokeColor('#cbd5e1').lineWidth(1).stroke();
        y += 10;
      } else {
        // With uploaded letterhead: print clean metadata strip
        doc.rect(40, y, 515, 24).fill('#f8fafc');
        doc.strokeColor('#cbd5e1').lineWidth(1).rect(40, y, 515, 24).stroke();

        doc.fillColor('#1e40af').fontSize(10).font('Helvetica-Bold')
          .text('TAX INVOICE', 50, y + 6);
        doc.fillColor('#64748b').fontSize(8.5).font('Helvetica')
          .text(`Invoice #: ${bill.billNumber || 'DRAFT'}`, 180, y + 7);

        doc.fillColor('#334155').fontSize(8.5).font('Helvetica')
          .text(`Date: ${new Date(bill.billDate).toLocaleDateString('en-IN')}`, 340, y + 7, { width: 90, align: 'right' })
          .text(`Due: ${bill.dueDate ? new Date(bill.dueDate).toLocaleDateString('en-IN') : 'Immediate'}`, 435, y + 7, { width: 110, align: 'right' });

        y += 32;
      }

      // Client & Project Box (2 Columns)
      doc.rect(40, y, 252, 54).fill('#f8fafc');
      doc.strokeColor('#e2e8f0').rect(40, y, 252, 54).stroke();

      doc.fillColor('#1e40af').fontSize(8.5).font('Helvetica-Bold')
        .text('BILLED TO (CLIENT):', 48, y + 6);
      doc.fillColor('#0f172a').fontSize(9).font('Helvetica-Bold')
        .text(bill.client?.clientName || 'Counter Customer / Walk-In', 48, y + 18, { width: 236 });
      doc.fillColor('#475569').fontSize(8).font('Helvetica')
        .text(`GSTIN: ${bill.client?.gstin || 'N/A'}  |  Phone: ${bill.client?.phone || 'N/A'}`, 48, y + 30, { width: 236 });

      doc.rect(302, y, 253, 54).fill('#f8fafc');
      doc.strokeColor('#e2e8f0').rect(302, y, 253, 54).stroke();

      doc.fillColor('#1e40af').fontSize(8.5).font('Helvetica-Bold')
        .text(bill.billType === 'JOB_WISE' ? 'PROJECT & JOB CONTEXT:' : 'BILLING CLASSIFICATION:', 310, y + 6);
      if (bill.billType === 'JOB_WISE') {
        doc.fillColor('#0f172a').fontSize(9).font('Helvetica-Bold')
          .text(bill.project?.projectName || 'Project', 310, y + 18, { width: 235 });
        doc.fillColor('#475569').fontSize(8).font('Helvetica')
          .text(`Job: ${bill.job?.jobName || 'Job'} (${bill.job?.jobNumber || '-'})`, 310, y + 30, { width: 235 });
      } else {
        doc.fillColor('#059669').fontSize(9).font('Helvetica-Bold')
          .text('Direct Cash Billing (Counter Sale)', 310, y + 18, { width: 235 });
        doc.fillColor('#475569').fontSize(8).font('Helvetica')
          .text('Direct counter sale without project/job linkage', 310, y + 30, { width: 235 });
      }

      y += 62;

      // Items Table Header
      doc.rect(40, y, 515, 20).fill('#1e40af');
      doc.fillColor('#ffffff').fontSize(8.5).font('Helvetica-Bold')
        .text('#', 45, y + 5, { width: 20, align: 'center' })
        .text('Item Description', 70, y + 5, { width: 220 })
        .text('Qty', 295, y + 5, { width: 40, align: 'center' })
        .text('Rate', 340, y + 5, { width: 65, align: 'right' })
        .text('TAX', 410, y + 5, { width: 55, align: 'right' })
        .text('Total', 470, y + 5, { width: 80, align: 'right' });

      // Items Table Rows
      y += 24;
      doc.font('Helvetica').fontSize(8.5);
      const items = bill.billItems || [];
      items.forEach((item, index) => {
        const rowColor = index % 2 === 0 ? '#ffffff' : '#f8fafc';
        doc.rect(40, y - 4, 515, 20).fill(rowColor);

        doc.fillColor('#64748b').text(String(index + 1), 45, y, { width: 20, align: 'center' });
        doc.fillColor('#0f172a').text(item.description, 70, y, { width: 220 });
        doc.fillColor('#334155')
          .text(String(item.quantity), 295, y, { width: 40, align: 'center' })
          .text(formatRupees(item.rate), 340, y, { width: 65, align: 'right' })
          .text(`${Number(item.taxRate)}%`, 410, y, { width: 55, align: 'right' })
          .text(formatRupees(item.totalAmount), 470, y, { width: 80, align: 'right' });
        y += 20;
      });

      doc.moveTo(40, y + 2).lineTo(555, y + 2).strokeColor('#cbd5e1').stroke();
      y += 12;

      // Summary Box (Total = Main + TAX, Received, Outstanding)
      doc.fillColor('#334155').fontSize(8.5)
        .text('Main (Taxable Amount):', 310, y)
        .text(formatRupees(bill.mainAmount), 445, y, { align: 'right', width: 105 });
      y += 15;

      doc.text('TAX (GST Amount):', 310, y)
        .text(formatRupees(bill.taxAmount), 445, y, { align: 'right', width: 105 });
      y += 18;

      doc.moveTo(310, y).lineTo(555, y).strokeColor('#cbd5e1').stroke();
      y += 6;

      doc.fillColor('#1e40af').fontSize(10.5).font('Helvetica-Bold')
        .text('Total Invoice Amount:', 310, y)
        .text(formatRupees(bill.totalAmount), 445, y, { align: 'right', width: 105 });
      y += 20;

      doc.fillColor('#16a34a').fontSize(8.5).font('Helvetica')
        .text('Total Received:', 310, y)
        .text(formatRupees(bill.totalReceived), 445, y, { align: 'right', width: 105 });
      y += 15;

      doc.fillColor('#dc2626').font('Helvetica-Bold')
        .text('Outstanding Due:', 310, y)
        .text(formatRupees(bill.outstandingAmount), 445, y, { align: 'right', width: 105 });

      // Footer - Company uploaded letterhead footer if present (Image or Formatted Text), else standard
      if (templateAssets && templateAssets.footerBuffer) {
        try {
          doc.image(templateAssets.footerBuffer, 40, 750, { width: 515 });
        } catch {
          doc.fillColor('#94a3b8').fontSize(8).font('Helvetica')
            .text('This is a computer-generated invoice from Front Office Automation.', 40, 770, { align: 'center', width: 515 });
        }
      } else if (templateAssets && templateAssets.footerParagraphs && templateAssets.footerParagraphs.length > 0) {
        let fy = 740;
        doc.moveTo(40, fy).lineTo(555, fy).strokeColor('#e2e8f0').lineWidth(1).stroke();
        fy += 6;
        templateAssets.footerParagraphs.forEach((p) => {
          const align = p.align === 'center' ? 'center' : p.align === 'right' ? 'right' : 'left';
          const font = p.runs?.some((r) => r.isBold) ? 'Helvetica-Bold' : 'Helvetica';
          const color = p.runs?.[0]?.color || '#475569';
          doc.fillColor(color).fontSize(8).font(font).text(p.fullText, 40, fy, { width: 515, align });
          fy += 11;
        });
      } else {
        doc.fillColor('#94a3b8').fontSize(8).font('Helvetica')
          .text('This is a computer-generated invoice from Front Office Automation.', 40, 770, { align: 'center', width: 515 });
      }

      doc.end();
    } catch (err) {
      reject(err);
    }
  });
};

/**
 * Generate PDF Quotation (supports company uploaded template letterhead & tender mode)
 */
const generateQuotationPDF = (quotation, templateAssets = null) => {
  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({ margin: 40, size: 'A4', bufferPages: true });
      const buffers = [];
      doc.on('data', (buffer) => buffers.push(buffer));
      doc.on('end', () => resolve(Buffer.concat(buffers)));

      // Read structured quotation document metadata (DB columns with legacy description fallback)
      const extracted = extractQuotationMetadata(quotation);
      const docMeta = extracted.docMeta;

      if (docMeta) {
        // MULTI-PAGE STRUCTURED QUOTATION DOCUMENT (with automatic A4 page-break pagination)
        const PAGE_MAX_Y = 730;
        const additionalPages = Array.isArray(docMeta.additionalPages) ? docMeta.additionalPages : [];
        const afterPage1 = additionalPages.filter((p) => p.placement === 'AFTER_PAGE_1');
        const afterPage2 = additionalPages.filter((p) => p.placement === 'AFTER_PAGE_2');
        const endPages = additionalPages.filter((p) => !p.placement || p.placement === 'END');

        function drawPageHeader() {
          if (templateAssets && templateAssets.headerBuffer) {
            try {
              doc.image(templateAssets.headerBuffer, 40, 20, { width: 515 });
              return 140;
            } catch {}
          }
          // Typography header if no image
          doc.fillColor('#1e40af').fontSize(14).font('Helvetica-Bold')
            .text(quotation.company?.companyName || 'FOA Company', 40, 25);
          doc.fillColor('#64748b').fontSize(8).font('Helvetica')
            .text(`GSTIN: ${quotation.company?.gstin || 'Unregistered'} | Phone: ${quotation.company?.phone || 'N/A'}`, 40, 42);
          doc.moveTo(40, 55).lineTo(555, 55).strokeColor('#cbd5e1').stroke();
          return 65;
        }

        function drawPageFooter(pageNum, totalCount) {
          if (templateAssets && templateAssets.footerBuffer) {
            try {
              doc.image(templateAssets.footerBuffer, 40, 755, { width: 515 });
            } catch {}
          }
          doc.fillColor('#94a3b8').fontSize(8).font('Helvetica')
            .text(`Page ${pageNum} of ${totalCount}`, 40, 792, { align: 'center', width: 515 });
        }

        let y = drawPageHeader();

        const ensureSpace = (neededHeight) => {
          if (y + neededHeight > PAGE_MAX_Y) {
            doc.addPage();
            y = drawPageHeader();
          }
        };

        const drawRichTextWithBreaks = (text, fontSize = 8, lineGap = 2) => {
          if (!text) return;
          const paragraphs = String(text).split('\n');
          doc.font('Helvetica').fontSize(fontSize).fillColor('#334155');
          for (const para of paragraphs) {
            const lineHeight = Math.max(12, doc.heightOfString(para || ' ', { width: 515, lineGap }));
            ensureSpace(lineHeight + 2);
            doc.font('Helvetica').fontSize(fontSize).fillColor('#334155')
              .text(para || ' ', 40, y, { width: 515, lineGap });
            y = doc.y + 2;
          }
        };

        const drawSectionsList = (sections, gapAfter = 12) => {
          if (!Array.isArray(sections)) return;
          sections.forEach((sec) => {
            if (!sec.header && !sec.content) return;
            if (sec.header) {
              ensureSpace(32);
              doc.font('Helvetica-Bold').fontSize(9.5).fillColor('#0f172a').text(sec.header, 40, y, { width: 515 });
              y = doc.y + 4;
            }
            if (sec.content) {
              drawRichTextWithBreaks(sec.content, 8, 2);
              y += gapAfter - 2;
            }
          });
        };

        const renderAdditionalPages = (pages) => {
          pages.forEach((ap, aIdx) => {
            doc.addPage();
            y = drawPageHeader();
            if (ap.title) {
              doc.font('Helvetica-Bold').fontSize(11).fillColor('#0f172a')
                .text(ap.title || `Annexure ${aIdx + 1}`, 40, y, { width: 515 });
              y = doc.y + 10;
            }
            if (Array.isArray(ap.sections) && ap.sections.length > 0) {
              drawSectionsList(ap.sections, 12);
            }
            if (ap.content) {
              drawRichTextWithBreaks(ap.content, 8.5, 3);
            }
          });
        };

        // ==========================================
        // PAGE 1: Proposal Letter & Scope of Work
        // ==========================================

        // Ref No & Date
        doc.fillColor('#0f172a').fontSize(9).font('Helvetica-Bold')
          .text(docMeta.refNo || quotation.quotationNumber || 'DRAFT', 40, y);
        doc.text(`Date: ${docMeta.quotationDate || (quotation.quotationDate ? new Date(quotation.quotationDate).toLocaleDateString('en-IN') : '')}`, 40, y, { align: 'right', width: 515 });
        y += 20;

        // To, Recipient Block
        doc.font('Helvetica-Bold').fontSize(9).text('To,', 40, y);
        y += 14;
        const recipientLines = (docMeta.toRecipient || quotation.client?.clientName || 'Valued Client').split('\n');
        doc.font('Helvetica').fontSize(8.5).fillColor('#1e293b');
        for (const line of recipientLines) {
          if (line.trim()) {
            doc.text(line.trim(), 40, y);
            y += 12;
          }
        }
        y += 6;

        // Subject
        doc.font('Helvetica-Bold').fontSize(9).fillColor('#0f172a')
          .text('Subject: ', 40, y, { continued: true })
          .font('Helvetica').text(docMeta.subject || quotation.projectName || 'Quotation');
        y += 20;

        // Reference
        if (docMeta.reference) {
          doc.font('Helvetica-Bold').fontSize(9).fillColor('#0f172a')
            .text('Reference: ', 40, y, { continued: true })
            .font('Helvetica').text(docMeta.reference);
          y += 18;
        }

        // Salutation
        doc.font('Helvetica-Bold').fontSize(9).fillColor('#0f172a').text(docMeta.salutation || 'Dear Sir,', 40, y);
        y += 16;

        // Opening Paragraph
        if (docMeta.openingText) {
          doc.font('Helvetica').fontSize(8.5).fillColor('#334155')
            .text(docMeta.openingText, 40, y, { width: 515, lineGap: 2 });
          y = doc.y + 12;
        }

        // Dynamic Text Box Sections on Page 1 (with editable headers & automatic page break)
        if (Array.isArray(docMeta.page1Sections) && docMeta.page1Sections.length > 0) {
          drawSectionsList(docMeta.page1Sections, 12);
        } else if (docMeta.scopeOfWork) {
          ensureSpace(32);
          doc.font('Helvetica-Bold').fontSize(9.5).fillColor('#0f172a').text('Scope of Work: ', 40, y);
          y = doc.y + 4;
          drawRichTextWithBreaks(docMeta.scopeOfWork, 8, 2);
          y += 10;
        }

        renderAdditionalPages(afterPage1);

        // ==========================================
        // PAGE 2: Schedule of Rates (BOQ Table)
        // ==========================================
        doc.addPage();
        y = drawPageHeader();

        const drawBoqTableHeader = () => {
          doc.rect(40, y, 515, 20).fill('#1e3a8a');
          doc.fillColor('#ffffff').fontSize(8).font('Helvetica-Bold')
            .text('Item', 42, y + 5, { width: 30, align: 'center' })
            .text('Description of Item', 76, y + 5, { width: 235 })
            .text('Unit', 315, y + 5, { width: 35, align: 'center' })
            .text('Qty', 352, y + 5, { width: 35, align: 'center' })
            .text('Rate (Rs.)', 390, y + 5, { width: 60, align: 'right' })
            .text('Amount (Rs.)', 455, y + 5, { width: 95, align: 'right' });
          y += 20;
        };

        doc.font('Helvetica-Bold').fontSize(11).fillColor('#0f172a')
          .text('Schedule of Rates:', 40, y);
        y += 18;
        drawBoqTableHeader();

        // Table Rows
        const items = quotation.items || [];
        items.forEach((item, index) => {
          const rowBg = index % 2 === 0 ? '#ffffff' : '#f8fafc';
          doc.font('Helvetica').fontSize(7.5);
          const descHeight = Math.max(18, doc.heightOfString(item.description || '-', { width: 235 }) + 6);
          if (y + descHeight > PAGE_MAX_Y) {
            doc.addPage();
            y = drawPageHeader();
            drawBoqTableHeader();
          }
          doc.rect(40, y, 515, descHeight).fill(rowBg);
          doc.strokeColor('#e2e8f0').rect(40, y, 515, descHeight).stroke();

          doc.font('Helvetica').fontSize(8).fillColor('#475569')
            .text(String(index + 1), 42, y + 4, { width: 30, align: 'center' });
          doc.fillColor('#0f172a').fontSize(7.5)
            .text(item.description || '-', 76, y + 4, { width: 235 });
          doc.fillColor('#334155').fontSize(8)
            .text(item.unit || 'Job', 315, y + 4, { width: 35, align: 'center' })
            .text(String(item.quantity || 1), 352, y + 4, { width: 35, align: 'center' })
            .text(formatRupees(item.rate), 390, y + 4, { width: 60, align: 'right' })
            .font('Helvetica-Bold')
            .text(formatRupees(item.totalAmount), 455, y + 4, { width: 95, align: 'right' });

          y += descHeight;
        });

        ensureSpace(64);

        // Summary Rows
        const subtotalStr = formatRupees(quotation.subtotal);
        const taxStr = formatRupees(quotation.taxTotal);
        const grandTotalStr = formatRupees(quotation.grandTotal);

        // Sub Total
        doc.rect(40, y, 515, 18).fill('#f1f5f9');
        doc.strokeColor('#cbd5e1').rect(40, y, 515, 18).stroke();
        doc.font('Helvetica-Bold').fontSize(8).fillColor('#0f172a')
          .text('Sub Total', 76, y + 4)
          .text(subtotalStr, 455, y + 4, { width: 95, align: 'right' });
        y += 18;

        // GST
        doc.rect(40, y, 515, 18).fill('#ffffff');
        doc.strokeColor('#cbd5e1').rect(40, y, 515, 18).stroke();
        doc.font('Helvetica-Bold').fontSize(8).fillColor('#0f172a')
          .text('Add GST @ 18%', 76, y + 4)
          .text(taxStr, 455, y + 4, { width: 95, align: 'right' });
        y += 18;

        // Grand Total & In words
        doc.rect(40, y, 515, 22).fill('#e0e7ff');
        doc.strokeColor('#93c5fd').rect(40, y, 515, 22).stroke();
        doc.font('Helvetica-Bold').fontSize(8.5).fillColor('#1e3a8a')
          .text(docMeta.amountInWords || `${grandTotalStr} Rupees Only`, 76, y + 5, { width: 360 })
          .text(grandTotalStr, 455, y + 5, { width: 95, align: 'right' });
        y += 26;

        // Dynamic Text Box Sections on Page 2 (Notes, etc.)
        if (Array.isArray(docMeta.page2Sections) && docMeta.page2Sections.length > 0) {
          drawSectionsList(docMeta.page2Sections, 12);
        }

        renderAdditionalPages(afterPage2);

        // ==========================================
        // PAGE 3: Conditions, Payment Terms & Signatures
        // ==========================================
        doc.addPage();
        y = drawPageHeader();

        // Dynamic Text Box Sections on Page 3 (with custom editable headers)
        if (Array.isArray(docMeta.page3Sections) && docMeta.page3Sections.length > 0) {
          drawSectionsList(docMeta.page3Sections, 14);
        } else {
          // Conditions fallback
          if (docMeta.conditions) {
            ensureSpace(32);
            doc.font('Helvetica-Bold').fontSize(9.5).fillColor('#0f172a').text('Conditions:', 40, y);
            y = doc.y + 4;
            drawRichTextWithBreaks(docMeta.conditions, 8, 2);
            y += 12;
          }

          // Terms of Payment fallback
          if (docMeta.paymentTerms) {
            ensureSpace(32);
            doc.font('Helvetica-Bold').fontSize(9.5).fillColor('#0f172a').text('Terms of Payment:-', 40, y);
            y = doc.y + 4;
            drawRichTextWithBreaks(docMeta.paymentTerms, 8, 2);
            y += 12;
          }
        }

        ensureSpace(120);
        // Time of Completion
        if (docMeta.timeOfCompletion) {
          doc.font('Helvetica-Bold').fontSize(9).fillColor('#0f172a')
            .text('Time of Completion: ', 40, y, { continued: true })
            .font('Helvetica').text(docMeta.timeOfCompletion);
          y += 18;
        }

        // Closing
        doc.font('Helvetica').fontSize(8.5).fillColor('#334155')
          .text(docMeta.closingText || 'Thanking you and assuring you of our best services at all times.', 40, y);
        y += 20;

        // Signatory Block
        doc.font('Helvetica').fontSize(9).fillColor('#0f172a').text('Yours faithfully,', 40, y);
        y += 14;
        doc.font('Helvetica-Bold').fontSize(9).text(docMeta.signatoryCompany || `For ${quotation.company?.companyName || 'Pioneer Surveyors'}`, 40, y);
        y += 26;
        if (docMeta.signatoryName) {
          doc.font('Helvetica-Bold').fontSize(9.5).text(docMeta.signatoryName, 40, y);
          y += 14;
        }
        if (docMeta.signatoryDesignation) {
          doc.font('Helvetica').fontSize(8.5).fillColor('#475569').text(docMeta.signatoryDesignation, 40, y);
          y += 12;
        }
        if (docMeta.signatoryPhone) {
          doc.font('Helvetica').fontSize(8.5).fillColor('#475569').text(docMeta.signatoryPhone, 40, y);
          y += 12;
        }

        // ==========================================
        // ADDITIONAL PAGES (+ Add Page)
        // ==========================================
        renderAdditionalPages(endPages);

        // Stamp accurate footer on every buffered page
        const pageRange = doc.bufferedPageRange();
        for (let i = 0; i < pageRange.count; i++) {
          doc.switchToPage(i);
          drawPageFooter(i + 1, pageRange.count);
        }

        doc.end();
        return;
      }

      // Structured tendering metadata (for standard layout)
      const isTender = extracted.isTender;
      const tenderNo = extracted.tenderNumber;
      const tenderDept = extracted.tenderDepartment;
      const tenderDeadline = extracted.tenderSubmissionDeadline;
      const tenderEmd = extracted.tenderEmdAmount;
      const cleanDesc = extracted.cleanDescription;

      let y = 30;

      // Render Uploaded Letterhead Header if present
      if (templateAssets && templateAssets.headerBuffer) {
        try {
          doc.image(templateAssets.headerBuffer, 40, 20, { width: 515 });
          y = 145; // Start content below the letterhead header graphic
        } catch {
          y = 30;
        }
      }

      if (!templateAssets || !templateAssets.headerBuffer) {
        // Standard typography header
        doc.fillColor(isTender ? '#b45309' : '#1e40af')
          .fontSize(20)
          .font('Helvetica-Bold')
          .text(isTender ? 'TENDER QUOTATION / BID PROPOSAL' : 'COMMERCIAL QUOTATION', 40, y);

        doc.fillColor('#64748b').fontSize(9).font('Helvetica')
          .text(`Ref: ${quotation.quotationNumber || 'DRAFT'}`, 40, y + 24);

        doc.fillColor('#0f172a').fontSize(12).font('Helvetica-Bold')
          .text(quotation.company?.companyName || 'FOA Tenant', 350, y, { align: 'right' });
        doc.fillColor('#475569').fontSize(8.5).font('Helvetica')
          .text(`GSTIN: ${quotation.company?.gstin || 'Unregistered'}`, 350, y + 16, { align: 'right' })
          .text(`Date: ${new Date(quotation.quotationDate).toLocaleDateString('en-IN')}`, 350, y + 28, { align: 'right' })
          .text(`Valid Until: ${quotation.validUntil ? new Date(quotation.validUntil).toLocaleDateString('en-IN') : '30 days'}`, 350, y + 40, { align: 'right' });

        y += 58;
        doc.moveTo(40, y).lineTo(555, y).strokeColor('#cbd5e1').stroke();
        y += 10;
      } else {
        // With uploaded letterhead: print clean metadata strip
        doc.rect(40, y, 515, 24).fill('#f8fafc');
        doc.strokeColor('#cbd5e1').rect(40, y, 515, 24).stroke();

        doc.fillColor(isTender ? '#b45309' : '#1e40af').fontSize(10).font('Helvetica-Bold')
          .text(isTender ? 'TENDER BID PROPOSAL' : 'QUOTATION', 50, y + 6);
        doc.fillColor('#64748b').fontSize(8.5).font('Helvetica')
          .text(`Ref: ${quotation.quotationNumber || 'DRAFT'}`, 180, y + 7);

        doc.fillColor('#334155').fontSize(8.5).font('Helvetica')
          .text(`Date: ${new Date(quotation.quotationDate).toLocaleDateString('en-IN')}`, 340, y + 7, { width: 90, align: 'right' })
          .text(`Valid: ${quotation.validUntil ? new Date(quotation.validUntil).toLocaleDateString('en-IN') : '30 days'}`, 435, y + 7, { width: 110, align: 'right' });

        y += 32;
      }

      // Tender procurement details box (if tendering)
      if (isTender && (tenderNo || tenderDept || tenderDeadline || tenderEmd)) {
        doc.rect(40, y, 515, 36).fill('#fffbeb');
        doc.strokeColor('#fde68a').rect(40, y, 515, 36).stroke();

        doc.fillColor('#92400e').fontSize(8).font('Helvetica-Bold')
          .text('TENDER / NIT NO:', 50, y + 6)
          .text('DEPARTMENT / CLIENT:', 200, y + 6)
          .text('SUBMISSION DEADLINE:', 360, y + 6)
          .text('EMD / BID SECURITY:', 465, y + 6);

        doc.fillColor('#1e293b').fontSize(8.5).font('Helvetica')
          .text(tenderNo || 'N/A', 50, y + 18, { width: 140 })
          .text(tenderDept || 'N/A', 200, y + 18, { width: 150 })
          .text(tenderDeadline || 'N/A', 360, y + 18, { width: 100 })
          .text(tenderEmd || 'N/A', 465, y + 18, { width: 85 });

        y += 44;
      }

      // Client & Project Box (2 Columns)
      doc.rect(40, y, 252, 54).fill('#f8fafc');
      doc.strokeColor('#e2e8f0').rect(40, y, 252, 54).stroke();

      doc.fillColor('#1e40af').fontSize(8.5).font('Helvetica-Bold')
        .text(isTender ? 'TENDERING AUTHORITY / CLIENT:' : 'QUOTATION FOR (CLIENT):', 48, y + 6);
      doc.fillColor('#0f172a').fontSize(9).font('Helvetica-Bold')
        .text(quotation.client?.clientName || 'Valued Client', 48, y + 18, { width: 236 });
      doc.fillColor('#475569').fontSize(8).font('Helvetica')
        .text(`GSTIN: ${quotation.client?.gstin || 'N/A'}  |  Phone: ${quotation.client?.phone || 'N/A'}`, 48, y + 30, { width: 236 });

      doc.rect(302, y, 253, 54).fill('#f8fafc');
      doc.strokeColor('#e2e8f0').rect(302, y, 253, 54).stroke();

      doc.fillColor('#1e40af').fontSize(8.5).font('Helvetica-Bold')
        .text(isTender ? 'TENDER SCOPE / WORK TITLE:' : 'PROJECT REFERENCE & SUBJECT:', 310, y + 6);
      doc.fillColor('#0f172a').fontSize(9).font('Helvetica-Bold')
        .text(quotation.projectName || 'General Work', 310, y + 18, { width: 235 });
      if (cleanDesc) {
        doc.fillColor('#475569').fontSize(8).font('Helvetica')
          .text(cleanDesc.slice(0, 85) + (cleanDesc.length > 85 ? '...' : ''), 310, y + 30, { width: 235 });
      }

      y += 62;

      // Line Items Table Header
      doc.rect(40, y, 515, 20).fill(isTender ? '#78350f' : '#1e40af');
      doc.fillColor('#ffffff').fontSize(8.5).font('Helvetica-Bold')
        .text('#', 45, y + 5, { width: 20, align: 'center' })
        .text(isTender ? 'Schedule of Rates (BOQ Item Description)' : 'Item Description', 70, y + 5, { width: 240 })
        .text('Qty', 315, y + 5, { width: 35, align: 'center' })
        .text('Unit', 352, y + 5, { width: 38, align: 'center' })
        .text('Rate', 392, y + 5, { width: 55, align: 'right' })
        .text('Tax', 450, y + 5, { width: 35, align: 'center' })
        .text('Total (INR)', 488, y + 5, { width: 62, align: 'right' });

      y += 20;

      // Table Rows
      const items = quotation.items || [];
      items.forEach((item, index) => {
        const rowColor = index % 2 === 0 ? '#ffffff' : '#f8fafc';
        doc.rect(40, y, 515, 18).fill(rowColor);
        doc.strokeColor('#f1f5f9').rect(40, y, 515, 18).stroke();

        doc.font('Helvetica').fontSize(8).fillColor('#475569')
          .text(String(index + 1), 45, y + 4, { width: 20, align: 'center' });
        doc.fillColor('#0f172a')
          .text(item.description || '-', 70, y + 4, { width: 240, height: 14, ellipsis: true });
        doc.fillColor('#334155')
          .text(String(item.quantity || 1), 315, y + 4, { width: 35, align: 'center' })
          .text(item.unit || 'JOB', 352, y + 4, { width: 38, align: 'center' })
          .text(formatRupees(item.rate), 392, y + 4, { width: 55, align: 'right' })
          .text(`${Number(item.taxRate || 0)}%`, 450, y + 4, { width: 35, align: 'center' })
          .font('Helvetica-Bold')
          .text(formatRupees(item.totalAmount), 488, y + 4, { width: 62, align: 'right' });

        y += 18;
      });

      // Totals Box
      y += 6;
      doc.rect(340, y, 215, 52).fill('#f8fafc');
      doc.strokeColor('#cbd5e1').rect(340, y, 215, 52).stroke();

      doc.fillColor('#475569').fontSize(8).font('Helvetica')
        .text('Subtotal:', 350, y + 6)
        .text(formatRupees(quotation.subtotal), 445, y + 6, { width: 100, align: 'right' })
        .text('Estimated Tax Total:', 350, y + 18)
        .text(formatRupees(quotation.taxTotal), 445, y + 18, { width: 100, align: 'right' });

      doc.moveTo(350, y + 31).lineTo(545, y + 31).strokeColor('#cbd5e1').stroke();

      doc.fillColor(isTender ? '#b45309' : '#1e40af').fontSize(9.5).font('Helvetica-Bold')
        .text('Grand Total:', 350, y + 36)
        .text(formatRupees(quotation.grandTotal), 445, y + 36, { width: 100, align: 'right' });

      // Terms & Conditions Block (left side of totals)
      if (quotation.termsAndConditions) {
        doc.fillColor('#1e293b').fontSize(8).font('Helvetica-Bold')
          .text('Terms & Conditions:', 40, y + 6);
        doc.fillColor('#475569').fontSize(7.5).font('Helvetica')
          .text(quotation.termsAndConditions, 40, y + 18, { width: 285, height: 40, ellipsis: true });
      }

      y += 60;

      // Signatory Sign-off
      doc.fillColor('#64748b').fontSize(8).font('Helvetica')
        .text('Client Acceptance (Sign & Stamp)', 40, y + 10)
        .text(`For ${quotation.company?.companyName || 'FOA Company'}`, 390, y + 10, { width: 165, align: 'right' });
      doc.text('Authorized Signatory', 390, y + 30, { width: 165, align: 'right' });

      // Render Uploaded Letterhead Footer if present
      if (templateAssets && templateAssets.footerBuffer) {
        try {
          doc.image(templateAssets.footerBuffer, 40, 755, { width: 515 });
        } catch {}
      } else {
        doc.fillColor('#94a3b8').fontSize(7.5).font('Helvetica')
          .text('Generated via FOA Quotation Engine', 40, 780, { align: 'center', width: 515 });
      }

      doc.end();
    } catch (err) {
      reject(err);
    }
  });
};

/**
 * Generate PDF Payment Receipt
 */
const generatePaymentReceiptPDF = (payment, templateAssets = null) => {
  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({ margin: 40, size: 'A4' });
      const buffers = [];
      doc.on('data', (buffer) => buffers.push(buffer));
      doc.on('end', () => resolve(Buffer.concat(buffers)));

      const bill = payment.bill || {};
      const client = bill.client || {};
      const company = payment.company || bill.company || {};
      const allocation = payment.paymentAllocations?.[0] || {};

      let y = 30;
      const hasImageHeader = Boolean(templateAssets && templateAssets.headerBuffer);
      const hasTextHeader = Boolean(templateAssets && templateAssets.headerParagraphs && templateAssets.headerParagraphs.length > 0);
      const hasCustomHeader = hasImageHeader || hasTextHeader;

      // 1. Header: Render uploaded letterhead header if present, else default
      if (hasImageHeader) {
        try {
          doc.image(templateAssets.headerBuffer, 40, 20, { width: 515 });
          y = 145;
        } catch {
          y = 30;
        }
      } else if (hasTextHeader) {
        templateAssets.headerParagraphs.forEach((p, idx) => {
          const isFirst = idx === 0;
          const text = p.fullText || '';
          const align = p.align === 'center' ? 'center' : p.align === 'right' ? 'right' : 'left';
          const color = p.runs?.[0]?.color || (isFirst ? '#059669' : '#334155');
          const fontSize = isFirst ? 16 : 9;
          const font = (isFirst || p.runs?.some((r) => r.isBold)) ? 'Helvetica-Bold' : 'Helvetica';

          doc.fillColor(color).fontSize(fontSize).font(font).text(text, 40, y, { width: 515, align });
          y += isFirst ? 20 : 13;
        });

        y += 6;
        doc.moveTo(40, y).lineTo(555, y).strokeColor('#059669').lineWidth(1.5).stroke();
        y += 10;
      }

      if (!hasCustomHeader) {
        // Default Header Banner
        doc.fillColor('#059669').fontSize(22).font('Helvetica-Bold').text('PAYMENT RECEIPT', 40, y);
        doc.fillColor('#64748b').fontSize(9).font('Helvetica').text(`Receipt #: ${payment.paymentNumber || 'REC-DRAFT'}`, 40, y + 26);
        doc.fillColor('#64748b').fontSize(9).font('Helvetica').text(`Date: ${payment.paymentDate ? new Date(payment.paymentDate).toLocaleDateString('en-IN') : 'N/A'}`, 40, y + 38);

        // Company Info (Right)
        doc.fillColor('#0f172a').fontSize(12).font('Helvetica-Bold').text(company.companyName || 'FOA Tenant Company', 320, y, { align: 'right' });
        doc.fillColor('#475569').fontSize(8.5).font('Helvetica')
          .text(`GSTIN: ${company.gstin || 'Unregistered'}`, 320, y + 16, { align: 'right' })
          .text(`Phone: ${company.phone || '-'}  |  Email: ${company.email || '-'}`, 320, y + 28, { align: 'right' })
          .text(`Address: ${[company.addressLine, company.city, company.state].filter(Boolean).join(', ') || '-'}`, 320, y + 40, { align: 'right' });

        y += 58;
        doc.moveTo(40, y).lineTo(555, y).strokeColor('#cbd5e1').lineWidth(1).stroke();
        y += 15;
      } else {
        // Custom Letterhead: Clean receipt metadata strip
        doc.rect(40, y, 515, 24).fill('#ecfdf5');
        doc.strokeColor('#a7f3d0').lineWidth(1).rect(40, y, 515, 24).stroke();

        doc.fillColor('#065f46').fontSize(10).font('Helvetica-Bold')
          .text('PAYMENT RECEIPT', 50, y + 6);
        doc.fillColor('#047857').fontSize(8.5).font('Helvetica')
          .text(`Receipt #: ${payment.paymentNumber || 'REC-DRAFT'}`, 200, y + 7)
          .text(`Date: ${payment.paymentDate ? new Date(payment.paymentDate).toLocaleDateString('en-IN') : 'N/A'}`, 400, y + 7, { align: 'right', width: 145 });

        y += 34;
      }

      // Box 1: Bill & Client Information (Two Columns)
      doc.rect(40, y, 250, 76).fill('#f8fafc');
      doc.strokeColor('#e2e8f0').rect(40, y, 250, 76).stroke();

      doc.fillColor('#059669').fontSize(8.5).font('Helvetica-Bold').text('RECEIVED FROM (CLIENT):', 48, y + 8);
      doc.fillColor('#0f172a').fontSize(9.5).font('Helvetica-Bold').text(client.clientName || 'Counter Customer / Walk-In', 48, y + 22, { width: 234 });
      doc.fillColor('#475569').fontSize(8).font('Helvetica')
        .text(`Client Code: ${client.clientCode || '-'}`, 48, y + 36)
        .text(`GSTIN: ${client.gstin || 'N/A'}`, 48, y + 48)
        .text(`Contact: ${client.phone || '-'}`, 48, y + 60);

      doc.rect(305, y, 250, 76).fill('#f8fafc');
      doc.strokeColor('#e2e8f0').rect(305, y, 250, 76).stroke();

      doc.fillColor('#059669').fontSize(8.5).font('Helvetica-Bold').text('RECORDED AGAINST INVOICE:', 313, y + 8);
      doc.fillColor('#0f172a').fontSize(9.5).font('Helvetica-Bold').text(`Bill #: ${bill.billNumber || 'Direct Payment'}`, 313, y + 22, { width: 234 });
      doc.fillColor('#475569').fontSize(8).font('Helvetica')
        .text(`Bill Mode: ${bill.billType === 'JOB_WISE' ? 'Job Wise Contract' : 'Direct Cash Sale'}`, 313, y + 36)
        .text(`Project: ${bill.project?.projectName || '-'}`, 313, y + 48)
        .text(`Job: ${bill.job?.jobName || '-'}`, 313, y + 60);

      y += 90;

      // Box 2: Payment Receipt Details & Allocation Table
      doc.rect(40, y, 515, 20).fill('#059669');
      doc.fillColor('#ffffff').fontSize(8.5).font('Helvetica-Bold')
        .text('Allocation Component', 50, y + 5, { width: 250 })
        .text('Allocated Amount', 350, y + 5, { width: 195, align: 'right' });

      y += 22;
      const mainAllocated = allocation.mainAmountAllocated ?? (payment.amount ? Number(payment.amount) : 0);
      const taxAllocated = allocation.taxAmountAllocated ?? 0;

      doc.rect(40, y, 515, 18).fill('#ffffff');
      doc.fillColor('#0f172a').fontSize(8.5).font('Helvetica')
        .text('Main (Taxable Base Revenue Allocation)', 50, y + 4)
        .text(formatRupees(mainAllocated), 350, y + 4, { width: 195, align: 'right' });
      y += 18;

      doc.rect(40, y, 515, 18).fill('#f8fafc');
      doc.fillColor('#0f172a').fontSize(8.5).font('Helvetica')
        .text('TAX (GST Component Allocation)', 50, y + 4)
        .text(formatRupees(taxAllocated), 350, y + 4, { width: 195, align: 'right' });
      y += 18;

      doc.moveTo(40, y).lineTo(555, y).strokeColor('#cbd5e1').stroke();
      y += 8;

      // Total Received Highlight Box
      doc.rect(40, y, 515, 32).fill('#ecfdf5');
      doc.strokeColor('#a7f3d0').rect(40, y, 515, 32).stroke();
      doc.fillColor('#065f46').fontSize(11).font('Helvetica-Bold')
        .text('TOTAL AMOUNT RECEIVED THIS PAYMENT:', 50, y + 10)
        .text(formatRupees(payment.amount), 350, y + 10, { width: 195, align: 'right' });

      y += 42;

      // Box 3: Invoice Balance Status After Payment
      if (bill.totalAmount) {
        doc.rect(40, y, 515, 50).fill('#f8fafc');
        doc.strokeColor('#e2e8f0').rect(40, y, 515, 50).stroke();

        doc.fillColor('#334155').fontSize(8.5).font('Helvetica')
          .text(`Original Invoice Total: ${formatRupees(bill.totalAmount)}`, 50, y + 6)
          .text(`Total Received on Bill: ${formatRupees(bill.totalReceived)}`, 50, y + 20)
          .text(`Bill Payment Status: ${bill.paymentStatus || 'PARTIALLY_PAID'}`, 50, y + 34);

        doc.fillColor('#b91c1c').fontSize(9.5).font('Helvetica-Bold')
          .text('Current Balance Due on Invoice:', 280, y + 18)
          .text(formatRupees(bill.outstandingAmount), 440, y + 18, { width: 105, align: 'right' });

        y += 60;
      }

      // Box 4: Transaction & Audit Meta
      doc.fillColor('#475569').fontSize(8.5).font('Helvetica')
        .text(`Payment Mode: ${payment.paymentMode || 'BANK'}`, 40, y)
        .text(`Transaction / UTR Reference: ${payment.transactionReference || 'N/A'}`, 240, y)
        .text(`Payment Status: ${payment.status || 'APPROVED'}`, 440, y, { align: 'right' });

      if (payment.remarks) {
        y += 14;
        doc.fillColor('#64748b').fontSize(8).font('Helvetica-Oblique').text(`Remarks: ${payment.remarks}`, 40, y);
      }

      if (payment.receiver?.name) {
        y += 14;
        doc.fillColor('#64748b').fontSize(8).font('Helvetica').text(`Recorded / Received by: ${payment.receiver.name} (${payment.receiver.email || ''})`, 40, y);
      }

      // Footer - Company uploaded letterhead footer if present, else standard
      if (templateAssets && templateAssets.footerBuffer) {
        try {
          doc.image(templateAssets.footerBuffer, 40, 750, { width: 515 });
        } catch {
          doc.fillColor('#94a3b8').fontSize(8).font('Helvetica')
            .text('This is an official computer-generated payment receipt from Front Office Automation.', 40, 770, { align: 'center', width: 515 });
        }
      } else if (templateAssets && templateAssets.footerParagraphs && templateAssets.footerParagraphs.length > 0) {
        let fy = 740;
        doc.moveTo(40, fy).lineTo(555, fy).strokeColor('#e2e8f0').lineWidth(1).stroke();
        fy += 6;
        templateAssets.footerParagraphs.forEach((p) => {
          const align = p.align === 'center' ? 'center' : p.align === 'right' ? 'right' : 'left';
          const font = p.runs?.some((r) => r.isBold) ? 'Helvetica-Bold' : 'Helvetica';
          const color = p.runs?.[0]?.color || '#475569';
          doc.fillColor(color).fontSize(8).font(font).text(p.fullText, 40, fy, { width: 515, align });
          fy += 11;
        });
      } else {
        doc.fillColor('#94a3b8').fontSize(8).font('Helvetica')
          .text('This is an official computer-generated payment receipt from Front Office Automation.', 40, 770, { align: 'center', width: 515 });
      }

      doc.end();
    } catch (err) {
      reject(err);
    }
  });
};

/**
 * Shared multi-page HR Letter PDF generator (Offer Letter & Joining Letter)
 * Supports custom company letterhead header/footer assets & structured documentData
 */
const generateHrLetterPDF = (record, kind = 'OFFER', templateAssets = null) => {
  return new Promise((resolve, reject) => {
    try {
      const isOffer = kind === 'OFFER';
      const accent = isOffer ? '#1e3a8a' : '#065f46';
      const boxBg = isOffer ? '#f8fafc' : '#f0fdf4';
      const boxBorder = isOffer ? '#cbd5e1' : '#bbf7d0';
      const docMeta = record.documentData && typeof record.documentData === 'object' ? record.documentData : {};
      const additionalPages = Array.isArray(docMeta.additionalPages) ? docMeta.additionalPages : [];
      const afterPage1 = additionalPages.filter((p) => p.placement === 'AFTER_PAGE_1');
      const endPages = additionalPages.filter((p) => !p.placement || p.placement === 'END');
      const PAGE_MAX_Y = 725;

      const doc = new PDFDocument({ margin: 45, size: 'A4', bufferPages: true });
      const buffers = [];
      doc.on('data', (buffer) => buffers.push(buffer));
      doc.on('end', () => resolve(Buffer.concat(buffers)));

      const companyName = record.company?.companyName || record.organization?.name || 'Company';
      const companyAddressParts = [
        record.company?.addressLine,
        record.company?.city,
        record.company?.state,
        record.company?.postalCode,
        record.company?.country,
      ].filter(Boolean);

      const drawHeader = () => {
        if (templateAssets && templateAssets.headerBuffer) {
          try {
            doc.image(templateAssets.headerBuffer, 40, 20, { width: 515 });
            return 140;
          } catch {
            // fallback to typography
          }
        }
        doc.fillColor(accent).fontSize(17).font('Helvetica-Bold').text(companyName, 45, 38);
        if (companyAddressParts.length > 0) {
          doc.fillColor('#475569').fontSize(8.5).font('Helvetica')
            .text(companyAddressParts.join(', '), 45, 60, { width: 310 });
        }
        doc.fillColor('#0f172a').fontSize(13).font('Helvetica-Bold')
          .text(isOffer ? 'OFFER OF EMPLOYMENT' : 'JOINING LETTER', 350, 40, { align: 'right', width: 200 });
        doc.fillColor('#475569').fontSize(8.5).font('Helvetica')
          .text(`Ref: ${docMeta.refNo || (isOffer ? record.offerNumber : record.letterNumber) || '-'}`, 350, 58, { align: 'right', width: 200 })
          .text(
            `Date: ${new Date(isOffer ? record.offerDate : (record.issuedAt || record.createdAt)).toLocaleDateString('en-IN')}`,
            350,
            70,
            { align: 'right', width: 200 }
          );
        doc.moveTo(45, 92).lineTo(550, 92).strokeColor('#cbd5e1').lineWidth(1).stroke();
        return 108;
      };

      const drawFooter = (pageNum, totalCount) => {
        if (templateAssets && templateAssets.footerBuffer) {
          try {
            doc.image(templateAssets.footerBuffer, 40, 745, { width: 515 });
          } catch {
            // ignore
          }
        }
        doc.fillColor('#94a3b8').fontSize(7.5).font('Helvetica')
          .text(`Page ${pageNum} of ${totalCount}`, 45, 795, { align: 'center', width: 505 });
      };

      const recipientName = isOffer ? record.candidateName : record.employeeName;
      const recipientEmail = isOffer ? record.candidateEmail : record.employeeEmail;

      // ==================== PAGE 1 ====================
      let y = drawHeader();

      doc.fillColor('#0f172a').fontSize(9.5).font('Helvetica-Bold').text('To,', 45, y);
      y += 14;
      doc.font('Helvetica-Bold').fontSize(10.5).text(recipientName, 45, y);
      y += 14;
      doc.font('Helvetica').fontSize(9).fillColor('#334155').text(recipientEmail, 45, y);
      y += 13;
      if (isOffer && record.candidatePhone) {
        doc.text(`Phone: ${record.candidatePhone}`, 45, y);
        y += 13;
      }
      if (isOffer && record.candidateAddress) {
        doc.text(record.candidateAddress, 45, y, { width: 320 });
        y = doc.y + 8;
      } else {
        y += 6;
      }

      const subject =
        docMeta.subject ||
        (isOffer
          ? `Offer Letter for the position of ${record.designation}`
          : `Confirmation of Joining – ${record.designation}`);
      doc.fillColor('#0f172a').fontSize(10).font('Helvetica-Bold')
        .text(`Subject: ${subject}`, 45, y, { width: 505 });
      y = doc.y + 12;

      doc.fillColor('#1e293b').fontSize(9.5).font('Helvetica')
        .text(docMeta.salutation || `Dear ${recipientName},`, 45, y);
      y += 16;

      const openingText =
        docMeta.openingText ||
        (isOffer
          ? `We are pleased to extend an offer of employment to you for the position of ${record.designation} at ${companyName}.`
          : `Welcome to ${companyName}! Further to your acceptance of our offer, we are delighted to confirm your joining with us as ${record.designation}.`);
      doc.text(openingText, 45, y, { width: 505, lineGap: 3 });
      y = doc.y + 14;

      // Key Summary Box
      doc.rect(45, y, 505, 102).fill(boxBg);
      doc.strokeColor(boxBorder).rect(45, y, 505, 102).stroke();
      doc.fillColor(accent).fontSize(9).font('Helvetica-Bold')
        .text(isOffer ? 'KEY EMPLOYMENT TERMS' : 'APPOINTMENT DETAILS', 58, y + 8);

      const leftX = 58;
      const rightX = 310;
      const rowStart = y + 26;
      doc.fontSize(8.5).fillColor('#334155');
      doc.font('Helvetica-Bold').text('Designation: ', leftX, rowStart, { continued: true }).font('Helvetica').text(record.designation);
      doc.font('Helvetica-Bold').text('Department: ', rightX, rowStart, { continued: true }).font('Helvetica').text(record.department?.departmentName || 'General');

      doc.font('Helvetica-Bold').text('Annual CTC: ', leftX, rowStart + 18, { continued: true }).font('Helvetica').text(formatRupees(record.salaryCtc));
      doc.font('Helvetica-Bold').text('Joining Date: ', rightX, rowStart + 18, { continued: true }).font('Helvetica').text(new Date(record.joiningDate).toLocaleDateString('en-IN'));

      doc.font('Helvetica-Bold').text('Work Location: ', leftX, rowStart + 36, { continued: true }).font('Helvetica').text(record.workLocation || 'Head Office');
      doc.font('Helvetica-Bold')
        .text(isOffer ? 'Employment Type: ' : 'Employee Code: ', rightX, rowStart + 36, { continued: true })
        .font('Helvetica').text(isOffer ? String(record.employmentType || 'FULL_TIME').replace('_', ' ') : (record.employeeCode || '-'));

      if (!isOffer) {
        doc.font('Helvetica-Bold').text('Probation: ', leftX, rowStart + 54, { continued: true }).font('Helvetica').text(`${record.probationMonths ?? 6} months`);
        doc.font('Helvetica-Bold').text('Reporting To: ', rightX, rowStart + 54, { continued: true }).font('Helvetica').text(record.reportingManager || 'Assigned Manager');
      } else if (record.expiryDate) {
        doc.font('Helvetica-Bold').text('Offer Valid Until: ', leftX, rowStart + 54, { continued: true }).font('Helvetica').text(new Date(record.expiryDate).toLocaleDateString('en-IN'));
      }

      y += 118;

      const page1Sections = Array.isArray(docMeta.page1Sections) && docMeta.page1Sections.length > 0
        ? docMeta.page1Sections
        : record.termsAndConditions
          ? [{ header: 'Terms & Conditions:', content: record.termsAndConditions }]
          : [];

      const ensureHrSpace = (needed) => {
        if (y + needed > PAGE_MAX_Y) {
          doc.addPage();
          y = drawHeader();
        }
      };

      const drawHrTextWithBreaks = (text) => {
        if (!text) return;
        const paragraphs = String(text).split('\n');
        doc.fillColor('#334155').fontSize(8.5).font('Helvetica');
        for (const para of paragraphs) {
          const h = Math.max(12, doc.heightOfString(para || ' ', { width: 505, lineGap: 2 }));
          ensureHrSpace(h + 2);
          doc.fillColor('#334155').fontSize(8.5).font('Helvetica')
            .text(para || ' ', 45, y, { width: 505, lineGap: 2 });
          y = doc.y + 2;
        }
      };

      const drawHrSections = (sections) => {
        if (!Array.isArray(sections)) return;
        sections.forEach((sec) => {
          if (!sec.header && !sec.content) return;
          if (sec.header) {
            ensureHrSpace(32);
            doc.fillColor('#0f172a').fontSize(9.5).font('Helvetica-Bold').text(sec.header, 45, y, { width: 505 });
            y = doc.y + 4;
          }
          if (sec.content) {
            drawHrTextWithBreaks(sec.content);
            y += 10;
          }
        });
      };

      const renderHrAdditionalPages = (pages) => {
        pages.forEach((p) => {
          doc.addPage();
          y = drawHeader();
          if (p.title) {
            doc.fillColor(accent).fontSize(11).font('Helvetica-Bold').text(p.title, 45, y, { width: 505 });
            y = doc.y + 10;
          }
          if (Array.isArray(p.sections) && p.sections.length > 0) {
            drawHrSections(p.sections);
          }
          if (p.content) {
            drawHrTextWithBreaks(p.content);
          }
        });
      };

      drawHrSections(page1Sections);

      renderHrAdditionalPages(afterPage1);

      // ==================== PAGE 2: COMPENSATION & TERMS ====================
      doc.addPage();
      y = drawHeader();

      doc.fillColor(accent).fontSize(10.5).font('Helvetica-Bold').text('Compensation Breakup:', 45, y);
      y += 16;

      doc.rect(45, y, 505, 20).fill(accent);
      doc.fillColor('#ffffff').fontSize(8.5).font('Helvetica-Bold')
        .text('#', 50, y + 5, { width: 25, align: 'center' })
        .text('Compensation Component', 82, y + 5, { width: 245 })
        .text('Monthly (INR)', 335, y + 5, { width: 100, align: 'right' })
        .text('Annual (INR)', 440, y + 5, { width: 102, align: 'right' });
      y += 20;

      const compItems = Array.isArray(docMeta.compensationItems) && docMeta.compensationItems.length > 0
        ? docMeta.compensationItems
        : [{ component: 'Total Annual Compensation (CTC)', annualAmount: Number(record.salaryCtc || 0) / 100 }];

      compItems.forEach((item, idx) => {
        const annual = Number(item.annualAmount ?? (Number(item.monthlyAmount || 0) * 12)) || 0;
        const monthly = Number(item.monthlyAmount ?? (annual / 12)) || 0;
        doc.rect(45, y, 505, 20).fill(idx % 2 === 0 ? '#ffffff' : '#f8fafc');
        doc.strokeColor('#e2e8f0').rect(45, y, 505, 20).stroke();
        doc.font('Helvetica').fontSize(8.5).fillColor('#334155')
          .text(String(idx + 1), 50, y + 5, { width: 25, align: 'center' })
          .text(item.component || 'Component', 82, y + 5, { width: 245 })
          .text(`INR ${monthly.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`, 335, y + 5, { width: 100, align: 'right' })
          .text(`INR ${annual.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`, 440, y + 5, { width: 102, align: 'right' });
        y += 20;
      });

      doc.rect(45, y, 505, 22).fill('#e0e7ff');
      doc.strokeColor('#93c5fd').rect(45, y, 505, 22).stroke();
      doc.font('Helvetica-Bold').fontSize(8.5).fillColor('#1e3a8a')
        .text(docMeta.amountInWords || 'Total Annual CTC', 58, y + 6, { width: 350 })
        .text(formatRupees(record.salaryCtc), 420, y + 6, { width: 122, align: 'right' });
      y += 32;

      const page2Sections = Array.isArray(docMeta.page2Sections) ? docMeta.page2Sections : [];
      drawHrSections(page2Sections);

      if (!isOffer) {
        ensureHrSpace(56);
        doc.rect(45, y, 505, 44).fill('#eff6ff');
        doc.strokeColor('#bfdbfe').rect(45, y, 505, 44).stroke();
        doc.fillColor('#1e40af').fontSize(8.5).font('Helvetica-Bold')
          .text('PORTAL ACCESS & FIRST LOGIN', 58, y + 7);
        doc.fillColor('#1e3a8a').fontSize(8).font('Helvetica')
          .text(
            `Login Email: ${record.employeeEmail}. Please use the default initial password shared at onboarding and change it immediately on first login.`,
            58,
            y + 19,
            { width: 480 }
          );
        y += 56;
      }

      if (docMeta.closingText) {
        ensureHrSpace(30);
        doc.fillColor('#334155').fontSize(8.5).font('Helvetica-Oblique').text(docMeta.closingText, 45, y, { width: 505 });
        y = doc.y + 20;
      }

      ensureHrSpace(80);
      const sigY = Math.max(y + 20, 620);
      doc.fillColor('#0f172a').fontSize(9).font('Helvetica-Bold')
        .text(docMeta.signatoryCompany || `For ${companyName}`, 45, sigY)
        .text(isOffer ? 'Candidate Acceptance' : 'Employee Acknowledgement', 370, sigY);
      doc.moveTo(45, sigY + 42).lineTo(200, sigY + 42).strokeColor('#94a3b8').stroke();
      doc.moveTo(370, sigY + 42).lineTo(540, sigY + 42).strokeColor('#94a3b8').stroke();
      doc.fillColor('#475569').fontSize(8).font('Helvetica')
        .text(docMeta.signatoryName || 'Authorized Signatory', 45, sigY + 48)
        .text(recipientName, 370, sigY + 48);
      if (docMeta.signatoryDesignation) {
        doc.text(docMeta.signatoryDesignation, 45, sigY + 59);
      }

      // ==================== ADDITIONAL PAGES ====================
      renderHrAdditionalPages(endPages);

      const hrRange = doc.bufferedPageRange();
      for (let i = 0; i < hrRange.count; i++) {
        doc.switchToPage(i);
        drawFooter(i + 1, hrRange.count);
      }

      doc.end();
    } catch (err) {
      reject(err);
    }
  });
};

const generateOfferLetterPDF = (offer, templateAssets = null) =>
  generateHrLetterPDF(offer, 'OFFER', templateAssets);

const generateJoiningLetterPDF = (letter, templateAssets = null) =>
  generateHrLetterPDF(letter, 'JOINING', templateAssets);

module.exports = {
  generateBillPDF,
  generateQuotationPDF,
  generatePaymentReceiptPDF,
  generateOfferLetterPDF,
  generateJoiningLetterPDF,
};

