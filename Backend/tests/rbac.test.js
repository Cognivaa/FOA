const request = require('supertest');
const app = require('../src/server');
const prisma = require('../src/config/prisma');

describe('Dynamic RBAC & Permission Enforcement Tests', () => {
  let tenant = {};

  beforeAll(async () => {
    const res = await request(app)
      .post('/api/v1/auth/register')
      .send({
        organizationName: `RBAC Enterprise ${Date.now()}`,
        ownerName: 'Admin User',
        email: `rbac_admin_${Date.now()}@enterprise.com`,
        phone: '+919876500000',
        password: 'Password123',
      });

    tenant = {
      token: res.body.data.accessToken,
      orgId: res.body.data.organization.id,
      companyId: res.body.data.company.id,
    };
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  test('Public endpoint does not require authentication token', async () => {
    const res = await request(app).get('/api/v1/health/database');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
  });

  test('Protected endpoint without token returns 401 Unauthorized', async () => {
    const res = await request(app).get('/api/v1/companies');
    expect(res.status).toBe(401);
  });

  test('Owner / Admin token has full authorized access to view companies', async () => {
    const res = await request(app)
      .get('/api/v1/companies')
      .set('Authorization', `Bearer ${tenant.token}`)
      .set('x-company-id', tenant.companyId);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.data)).toBe(true);
  });
});

