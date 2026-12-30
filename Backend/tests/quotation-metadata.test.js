const request = require('supertest');
const app = require('../src/server');
const prisma = require('../src/config/prisma');

describe('Quotation Structured Metadata & Tender Columns', () => {
  let tenant;
  let clientId;
  let structuredQuoteId;
  let legacyQuoteId;

  beforeAll(async () => {
    const res = await request(app)
      .post('/api/v1/auth/register')
      .send({
        organizationName: `QMeta Org ${Date.now()}`,
        ownerName: 'QMeta Admin',
        email: `qmeta_${Date.now()}@test.com`,
        phone: '+919876543211',
        password: 'Password123',
      });
    expect(res.status).toBe(201);

    tenant = {
      accessToken: res.body.data.accessToken,
      organizationId: res.body.data.organization.id,
      companyId: res.body.data.company.id,
    };

    const clientRes = await request(app)
      .post('/api/v1/clients')
      .set('Authorization', `Bearer ${tenant.accessToken}`)
      .set('x-company-id', tenant.companyId)
      .send({
        companyId: tenant.companyId,
        clientName: 'Infrastructure Authority',
        clientCode: `INF-${Date.now().toString().slice(-6)}`,
        email: 'infra@example.com',
      });
    expect(clientRes.status).toBe(201);
    clientId = clientRes.body.data.id;
  });

  afterAll(async () => {
    if (tenant?.organizationId) {
      await prisma.organization.delete({ where: { id: tenant.organizationId } }).catch(() => {});
    }
    await prisma.$disconnect();
  });

  it('1. Should create a tendering quotation with structured DB columns instead of description prefix', async () => {
    const docMeta = {
      refNo: 'REF-TEND-2026-01',
      subject: 'Soil Investigation for Bridge Project',
      salutation: 'Dear Sir,',
      scopeOfWork: 'Geotechnical boring and laboratory testing.',
      page1Sections: [{ id: 'p1_1', header: 'Scope of Work:', content: 'Geotechnical boring and laboratory testing.' }],
      signatoryName: 'A. Sharma',
      isTender: true,
    };

    const res = await request(app)
      .post('/api/v1/quotations')
      .set('Authorization', `Bearer ${tenant.accessToken}`)
      .set('x-company-id', tenant.companyId)
      .send({
        companyId: tenant.companyId,
        clientId,
        projectName: 'Soil Investigation for Bridge Project',
        description: 'Plain human-readable internal notes only.',
        quotationType: 'TENDERING',
        tenderNumber: 'NIT-2026-8841',
        tenderDepartment: 'Public Works Department',
        tenderSubmissionDeadline: '2026-12-31',
        tenderEmdAmount: '₹50,000 (FDR)',
        documentMeta: docMeta,
        quotationDate: '2026-12-01',
        validUntil: '2027-01-31',
        items: [
          { description: 'Borehole Drilling 150mm', quantity: 2, unit: 'NOS', rate: 15000, taxRate: 18 },
        ],
      });

    expect(res.status).toBe(201);
    const data = res.body.data;
    structuredQuoteId = data.id;

    expect(data.quotationType).toBe('TENDERING');
    expect(data.tenderNumber).toBe('NIT-2026-8841');
    expect(data.tenderDepartment).toBe('Public Works Department');
    expect(data.tenderEmdAmount).toBe('₹50,000 (FDR)');
    expect(data.description).toBe('Plain human-readable internal notes only.');
    expect(data.description).not.toContain('[QUOTATION_DOC:');
    expect(data.documentMeta.refNo).toBe('REF-TEND-2026-01');
    expect(data.documentMeta.signatoryName).toBe('A. Sharma');
  });

  it('2. Should filter by quotationType and search by tenderNumber on backend', async () => {
    // Create a normal quotation as well
    await request(app)
      .post('/api/v1/quotations')
      .set('Authorization', `Bearer ${tenant.accessToken}`)
      .set('x-company-id', tenant.companyId)
      .send({
        companyId: tenant.companyId,
        clientId,
        projectName: 'Standard Office Fitout',
        quotationType: 'NORMAL',
        quotationDate: '2026-12-02',
        validUntil: '2027-01-02',
        items: [{ description: 'Workstations', quantity: 5, unit: 'NOS', rate: 8000, taxRate: 18 }],
      });

    const filterRes = await request(app)
      .get('/api/v1/quotations?quotationType=TENDERING')
      .set('Authorization', `Bearer ${tenant.accessToken}`)
      .set('x-company-id', tenant.companyId);

    expect(filterRes.status).toBe(200);
    expect(filterRes.body.data.length).toBe(1);
    expect(filterRes.body.data[0].id).toBe(structuredQuoteId);

    const searchRes = await request(app)
      .get('/api/v1/quotations?search=NIT-2026-8841')
      .set('Authorization', `Bearer ${tenant.accessToken}`)
      .set('x-company-id', tenant.companyId);

    expect(searchRes.status).toBe(200);
    expect(searchRes.body.data.length).toBe(1);
    expect(searchRes.body.data[0].tenderNumber).toBe('NIT-2026-8841');
  });

  it('3. Should update documentMeta and allow clearing description cleanly', async () => {
    const res = await request(app)
      .patch(`/api/v1/quotations/${structuredQuoteId}`)
      .set('Authorization', `Bearer ${tenant.accessToken}`)
      .set('x-company-id', tenant.companyId)
      .send({
        description: '',
        tenderDepartment: 'NHAI Regional Office',
        documentMeta: {
          refNo: 'REF-TEND-2026-01-REV1',
          subject: 'Soil Investigation for Bridge Project',
          signatoryName: 'R. Verma',
          isTender: true,
          page1Sections: [
            { id: 'p1_1', header: 'Scope of Work:', content: 'Line 1\n'.repeat(15) },
          ],
          additionalPages: [
            {
              id: 'cont_1',
              title: 'Scope & Proposal Details (Continued)',
              placement: 'AFTER_PAGE_1',
              content: '',
              sections: [
                { id: 'sec_next', header: 'Moved Section:', content: 'Placed cleanly on next A4 page.' },
              ],
            },
          ],
        },
      });

    expect(res.status).toBe(200);
    expect(res.body.data.description).toBe('');
    expect(res.body.data.tenderDepartment).toBe('NHAI Regional Office');
    expect(res.body.data.documentMeta.signatoryName).toBe('R. Verma');
  });

  it('4. Should export valid PDF and DOCX using structured documentMeta columns', async () => {
    const pdfRes = await request(app)
      .get(`/api/v1/quotations/${structuredQuoteId}/pdf`)
      .set('Authorization', `Bearer ${tenant.accessToken}`)
      .set('x-company-id', tenant.companyId);
    expect(pdfRes.status).toBe(200);
    expect(pdfRes.headers['content-type']).toContain('application/pdf');
    expect(pdfRes.body.slice(0, 4).toString()).toBe('%PDF');

    const docxRes = await request(app)
      .get(`/api/v1/quotations/${structuredQuoteId}/docx`)
      .set('Authorization', `Bearer ${tenant.accessToken}`)
      .set('x-company-id', tenant.companyId)
      .responseType('blob');
    expect(docxRes.status).toBe(200);
    expect(docxRes.headers['content-type']).toContain('wordprocessingml.document');
    expect(Buffer.isBuffer(docxRes.body)).toBe(true);
    expect(docxRes.body.slice(0, 2).toString()).toBe('PK');
  });

  it('5. Should transparently normalize legacy [QUOTATION_DOC:...] payloads and avoid leaking tags on project conversion', async () => {
    const legacyMeta = {
      isTender: true,
      tenderNumber: 'LEG-TEND-099',
      scopeOfWork: 'Legacy tender scope of work',
      signatoryName: 'Legacy Signatory',
    };

    const createLegacy = await request(app)
      .post('/api/v1/quotations')
      .set('Authorization', `Bearer ${tenant.accessToken}`)
      .set('x-company-id', tenant.companyId)
      .send({
        companyId: tenant.companyId,
        clientId,
        projectName: 'Legacy Format Quotation',
        description: `[QUOTATION_DOC:${JSON.stringify(legacyMeta)}]\nClean fallback notes`,
        quotationDate: '2026-12-03',
        validUntil: '2027-01-03',
        items: [{ description: 'Survey Work', quantity: 1, unit: 'JOB', rate: 25000, taxRate: 18 }],
      });

    expect(createLegacy.status).toBe(201);
    legacyQuoteId = createLegacy.body.data.id;
    expect(createLegacy.body.data.quotationType).toBe('TENDERING');
    expect(createLegacy.body.data.tenderNumber).toBe('LEG-TEND-099');
    expect(createLegacy.body.data.description).toBe('Clean fallback notes');
    expect(createLegacy.body.data.documentMeta.signatoryName).toBe('Legacy Signatory');

    const convertRes = await request(app)
      .post(`/api/v1/quotations/${legacyQuoteId}/convert-to-project`)
      .set('Authorization', `Bearer ${tenant.accessToken}`)
      .set('x-company-id', tenant.companyId)
      .send({});

    expect(convertRes.status).toBe(201);
    expect(convertRes.body.data.description).toBe('Clean fallback notes');
    expect(convertRes.body.data.description).not.toContain('[QUOTATION_DOC:');
  });
});
