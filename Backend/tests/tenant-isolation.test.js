const request = require('supertest');
const app = require('../src/server');
const prisma = require('../src/config/prisma');

describe('Multi-Tenant Boundary Isolation Security Tests', () => {
  let tenantA = {};
  let tenantB = {};
  let clientA = {};

  beforeAll(async () => {
    // 1. Register Tenant A
    const resA = await request(app)
      .post('/api/v1/auth/register')
      .send({
        organizationName: `Alpha Corp ${Date.now()}`,
        ownerName: 'Alice Owner',
        email: `alice_${Date.now()}@alpha.com`,
        phone: '+919111111111',
        password: 'Password123',
      });

    tenantA = {
      token: resA.body.data.accessToken,
      orgId: resA.body.data.organization.id,
      companyId: resA.body.data.company.id,
    };

    // 2. Register Tenant B
    const resB = await request(app)
      .post('/api/v1/auth/register')
      .send({
        organizationName: `Beta Corp ${Date.now()}`,
        ownerName: 'Bob Owner',
        email: `bob_${Date.now()}@beta.com`,
        phone: '+919222222222',
        password: 'Password123',
      });

    tenantB = {
      token: resB.body.data.accessToken,
      orgId: resB.body.data.organization.id,
      companyId: resB.body.data.company.id,
    };

    // 3. Create private Client under Tenant A
    const clientRes = await request(app)
      .post('/api/v1/clients')
      .set('Authorization', `Bearer ${tenantA.token}`)
      .set('x-company-id', tenantA.companyId)
      .set('x-organization-id', tenantA.orgId)
      .send({
        companyId: tenantA.companyId,
        clientName: 'Alpha Secret Client Ltd',
        clientCode: `ASC-${Date.now().toString().slice(-4)}`,
        email: 'secret@alpha-client.com',
        phone: '+919876543210',
      });

    clientA = clientRes.body.data;
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  test('Tenant A should be able to view their own client', async () => {
    const res = await request(app)
      .get(`/api/v1/clients/${clientA.id}`)
      .set('Authorization', `Bearer ${tenantA.token}`)
      .set('x-company-id', tenantA.companyId);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.id).toBe(clientA.id);
  });

  test('SECURITY: Tenant B must NOT be able to read Tenant A client (Must return 404)', async () => {
    const res = await request(app)
      .get(`/api/v1/clients/${clientA.id}`)
      .set('Authorization', `Bearer ${tenantB.token}`)
      .set('x-company-id', tenantB.companyId);

    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
  });

  test('SECURITY: Tenant B must NOT be able to update Tenant A client', async () => {
    const res = await request(app)
      .patch(`/api/v1/clients/${clientA.id}`)
      .set('Authorization', `Bearer ${tenantB.token}`)
      .set('x-company-id', tenantB.companyId)
      .send({ clientName: 'Hacked by Tenant B' });

    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
  });

  test('SECURITY: Tenant B cannot spoof organizationId header to access Tenant A data', async () => {
    const res = await request(app)
      .get(`/api/v1/clients/${clientA.id}`)
      .set('Authorization', `Bearer ${tenantB.token}`)
      .set('x-company-id', tenantB.companyId)
      .set('x-organization-id', tenantA.orgId); // spoofed header

    // Backend middleware rejects spoofed header with 403 Forbidden
    expect([403, 404]).toContain(res.status);
    expect(res.body.success).toBe(false);
  });
});
