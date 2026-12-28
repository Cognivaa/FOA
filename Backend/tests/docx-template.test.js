const request = require('supertest');
const app = require('../src/server');
const prisma = require('../src/config/prisma');
const docxService = require('../src/services/docx.service');

describe('Quotation Word (.docx) Template Multi-Tenant Tests', () => {
  let tenant = {};
  let quotationId = null;

  beforeAll(async () => {
    const res = await request(app)
      .post('/api/v1/auth/register')
      .send({
        organizationName: `Docx Org ${Date.now()}`,
        ownerName: 'Docx Admin',
        email: `docx_${Date.now()}@test.com`,
        phone: '+919876543210',
        password: 'Password123',
      });

    tenant = {
      token: res.body.data.accessToken,
      orgId: res.body.data.organization.id,
      companyId: res.body.data.company.id,
    };

    // Create client
    const clientRes = await request(app)
      .post('/api/v1/clients')
      .set('Authorization', `Bearer ${tenant.token}`)
      .set('x-company-id', tenant.companyId)
      .send({
        companyId: tenant.companyId,
        clientName: 'Test Client Ltd',
        clientCode: `CL-${Date.now().toString().slice(-6)}`,
        email: 'client@test.com',
      });

    const clientId = clientRes.body.data.id;

    // Create quotation
    const quoteRes = await request(app)
      .post('/api/v1/quotations')
      .set('Authorization', `Bearer ${tenant.token}`)
      .set('x-company-id', tenant.companyId)
      .send({
        companyId: tenant.companyId,
        clientId,
        projectName: 'ERP System Implementation',
        description: 'Complete office automation setup',
        quotationDate: new Date().toISOString().split('T')[0],
        validUntil: new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0],
        items: [
          {
            description: 'Custom Software License',
            quantity: 1,
            unit: 'LIC',
            rate: 500,
            taxRate: 18,
          },
        ],
      });

    quotationId = quoteRes.body.data.id;
  });

  afterAll(async () => {
    if (tenant.orgId) {
      await prisma.organization.delete({ where: { id: tenant.orgId } }).catch(() => {});
    }
  });

  it('1. Should download the starter sample Word template (.docx)', async () => {
    const res = await request(app)
      .get('/api/v1/companies/quotation-template/sample')
      .set('Authorization', `Bearer ${tenant.token}`)
      .set('x-company-id', tenant.companyId)
      .responseType('blob');

    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toContain('wordprocessingml.document');
    expect(Buffer.isBuffer(res.body)).toBe(true);
    expect(res.body.length).toBeGreaterThan(1000);
  });

  it('2. Should download quotation as Word (.docx) using default template', async () => {
    const res = await request(app)
      .get(`/api/v1/quotations/${quotationId}/docx`)
      .set('Authorization', `Bearer ${tenant.token}`)
      .set('x-company-id', tenant.companyId)
      .responseType('blob');

    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toContain('wordprocessingml.document');
    expect(Buffer.isBuffer(res.body)).toBe(true);
    expect(res.body.length).toBeGreaterThan(1000);
  });

  it('3. Should reject an invalid corrupted file when uploading template', async () => {
    const badBuffer = Buffer.from('this is not a valid docx zip file');

    const res = await request(app)
      .post(`/api/v1/companies/${tenant.companyId}/quotation-template`)
      .set('Authorization', `Bearer ${tenant.token}`)
      .set('x-company-id', tenant.companyId)
      .attach('template', badBuffer, 'bad_template.docx');

    expect(res.status).toBe(400);
    expect(res.body.message).toContain('Invalid Word');
  });

  it('4. Should successfully upload a valid custom company .docx template', async () => {
    const validBuffer = await docxService.getDefaultTemplateBuffer();

    const res = await request(app)
      .post(`/api/v1/companies/${tenant.companyId}/quotation-template`)
      .set('Authorization', `Bearer ${tenant.token}`)
      .set('x-company-id', tenant.companyId)
      .attach('template', validBuffer, 'my_company_template.docx');

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.hasCustomTemplate).toBe(true);
  });

  it('5. Should generate quotation Word document using the uploaded custom template', async () => {
    const res = await request(app)
      .get(`/api/v1/quotations/${quotationId}/docx`)
      .set('Authorization', `Bearer ${tenant.token}`)
      .set('x-company-id', tenant.companyId)
      .responseType('blob');

    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toContain('wordprocessingml.document');
    expect(Buffer.isBuffer(res.body)).toBe(true);
    expect(res.body.length).toBeGreaterThan(1000);
  });

  it('6. Should preview the active company format with realistic mock data', async () => {
    const res = await request(app)
      .get(`/api/v1/companies/${tenant.companyId}/quotation-template/preview`)
      .set('Authorization', `Bearer ${tenant.token}`)
      .set('x-company-id', tenant.companyId)
      .responseType('blob');

    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toContain('wordprocessingml.document');
    expect(Buffer.isBuffer(res.body)).toBe(true);
    expect(res.body.length).toBeGreaterThan(1000);
  });

  it('7. Should allow reverting custom template to system default', async () => {
    const res = await request(app)
      .delete(`/api/v1/companies/${tenant.companyId}/quotation-template`)
      .set('Authorization', `Bearer ${tenant.token}`)
      .set('x-company-id', tenant.companyId);

    expect(res.status).toBe(200);
    expect(res.body.data.hasCustomTemplate).toBe(false);
  });

  it('8. Should download the starter sample Receipt Word template (.docx)', async () => {
    const res = await request(app)
      .get('/api/v1/companies/receipt-template/sample')
      .set('Authorization', `Bearer ${tenant.token}`)
      .set('x-company-id', tenant.companyId)
      .responseType('blob');

    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toContain('wordprocessingml.document');
    expect(Buffer.isBuffer(res.body)).toBe(true);
    expect(res.body.length).toBeGreaterThan(1000);
  });

  it('9. Should upload a custom receipt template and keep it separate from quotation and bill templates', async () => {
    const validReceiptBuffer = await docxService.getDefaultReceiptTemplateBuffer();

    const uploadRes = await request(app)
      .post(`/api/v1/companies/${tenant.companyId}/receipt-template`)
      .set('Authorization', `Bearer ${tenant.token}`)
      .set('x-company-id', tenant.companyId)
      .attach('template', validReceiptBuffer, 'custom_receipt_letterhead.docx');

    expect(uploadRes.status).toBe(200);
    expect(uploadRes.body.success).toBe(true);
    expect(uploadRes.body.data.hasCustomReceiptTemplate).toBe(true);

    // Verify company settings reflect separate formats
    const settingsRes = await request(app)
      .get(`/api/v1/companies/${tenant.companyId}/settings`)
      .set('Authorization', `Bearer ${tenant.token}`)
      .set('x-company-id', tenant.companyId);

    expect(settingsRes.status).toBe(200);
    expect(settingsRes.body.data.hasCustomReceiptTemplate).toBe(true);
    expect(settingsRes.body.data.activeReceiptFormat.type).toBe('COMPANY_UPLOADED');
    // Quotation template remains un-affected (false)
    expect(settingsRes.body.data.hasCustomTemplate).toBe(false);
  });

  it('10. Should preview the active company receipt format (.docx)', async () => {
    const res = await request(app)
      .get(`/api/v1/companies/${tenant.companyId}/receipt-template/preview`)
      .set('Authorization', `Bearer ${tenant.token}`)
      .set('x-company-id', tenant.companyId)
      .responseType('blob');

    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toContain('wordprocessingml.document');
    expect(Buffer.isBuffer(res.body)).toBe(true);
    expect(res.body.length).toBeGreaterThan(1000);
  });

  it('11. Should revert receipt template to system default', async () => {
    const res = await request(app)
      .delete(`/api/v1/companies/${tenant.companyId}/receipt-template`)
      .set('Authorization', `Bearer ${tenant.token}`)
      .set('x-company-id', tenant.companyId);

    expect(res.status).toBe(200);
    expect(res.body.data.hasCustomReceiptTemplate).toBe(false);
  });
});
