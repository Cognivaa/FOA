const request = require('supertest');
const app = require('../src/server');
const prisma = require('../src/config/prisma');

describe('Offer Letters, Joining Letters & Auto-Employee Creation', () => {
  const ts = Date.now();
  const orgAdminEmail = `hr_admin_${ts}@test.com`;
  const orgBAdminEmail = `hr_admin_b_${ts}@test.com`;
  const candidate1Email = `candidate1_${ts}@example.com`;
  const candidate2Email = `candidate2_${ts}@example.com`;
  const candidate3Email = `candidate3_${ts}@example.com`;

  let orgAId;
  let companyAId;
  let tokenA;
  let tokenB;
  let orgBId;

  let offer1Id;
  let offer1Token;
  let joining1Id;

  let offer2Id;
  let offer3Id;
  let offer3Token;

  const createdUserIds = [];

  beforeAll(async () => {
    const resA = await request(app)
      .post('/api/v1/auth/register')
      .send({
        organizationName: `HR Org A ${ts}`,
        ownerName: 'HR Admin A',
        email: orgAdminEmail,
        phone: '+919876543210',
        password: 'Password123',
      });
    expect(resA.status).toBe(201);
    orgAId = resA.body.data.organization.id;
    companyAId = resA.body.data.company.id;
    tokenA = resA.body.data.accessToken;
    createdUserIds.push(resA.body.data.user.id);

    const resB = await request(app)
      .post('/api/v1/auth/register')
      .send({
        organizationName: `HR Org B ${ts}`,
        ownerName: 'HR Admin B',
        email: orgBAdminEmail,
        phone: '+919876543211',
        password: 'Password123',
      });
    expect(resB.status).toBe(201);
    orgBId = resB.body.data.organization.id;
    tokenB = resB.body.data.accessToken;
    createdUserIds.push(resB.body.data.user.id);
  });

  afterAll(async () => {
    await prisma.joiningLetter.deleteMany({ where: { organizationId: { in: [orgAId, orgBId] } } });
    await prisma.offerLetter.deleteMany({ where: { organizationId: { in: [orgAId, orgBId] } } });
    await prisma.organization.deleteMany({ where: { id: { in: [orgAId, orgBId] } } });
    await prisma.user.deleteMany({
      where: {
        email: { in: [orgAdminEmail, orgBAdminEmail, candidate1Email, candidate2Email, candidate3Email] },
      },
    });
    await prisma.$disconnect();
  });

  test('Create Offer Letter and fetch via public acceptance token', async () => {
    const createRes = await request(app)
      .post('/api/v1/hr-letters/offers')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        candidateName: 'Aarav Candidate',
        candidateEmail: candidate1Email,
        candidatePhone: '9876500001',
        designation: 'Senior Engineer',
        employmentType: 'FULL_TIME',
        workLocation: 'Bengaluru',
        salaryCtc: 1200000,
        offerDate: '2026-12-24',
        joiningDate: '2027-01-15',
        formatType: 'INTERNSHIP',
        termsAndConditions: 'Standard probation of 6 months.',
        sendImmediately: true,
      });

    expect(createRes.status).toBe(201);
    expect(createRes.body.data.offerNumber).toBe('OFF-0001');
    expect(createRes.body.data.formatType).toBe('INTERNSHIP');
    expect(createRes.body.data.documentData).toBeTruthy();
    expect(Array.isArray(createRes.body.data.documentData.compensationItems)).toBe(true);
    expect(createRes.body.data.status).toBe('SENT');
    expect(createRes.body.data.acceptanceToken).toBeTruthy();

    offer1Id = createRes.body.data.id;
    offer1Token = createRes.body.data.acceptanceToken;

    const publicRes = await request(app).get(`/api/v1/hr-letters/public/offer/${offer1Token}`);
    expect(publicRes.status).toBe(200);
    expect(publicRes.body.data.candidateName).toBe('Aarav Candidate');
    expect(publicRes.body.data.company.id).toBe(companyAId);
  });

  test('Public offer acceptance creates employee with default login password and auto-generates Joining Letter', async () => {
    const acceptRes = await request(app).post(
      `/api/v1/hr-letters/public/offer/${offer1Token}/accept`
    );

    expect(acceptRes.status).toBe(200);
    expect(acceptRes.body.data.accountCreated).toBe(true);
    expect(acceptRes.body.data.defaultLoginPassword).toBe('Welcome@123');
    expect(acceptRes.body.data.mustChangePassword).toBe(true);
    expect(acceptRes.body.data.employee.employeeCode).toBe('EMP-0001');
    expect(acceptRes.body.data.joiningLetter.letterNumber).toBe('JNL-0001');
    expect(acceptRes.body.data.joiningLetter.status).toBe('ISSUED');

    joining1Id = acceptRes.body.data.joiningLetter.id;

    // Duplicate accept is rejected
    const dupRes = await request(app).post(
      `/api/v1/hr-letters/public/offer/${offer1Token}/accept`
    );
    expect(dupRes.status).toBe(409);

    // Employee appears in Employees list
    const empListRes = await request(app)
      .get('/api/v1/employees')
      .set('Authorization', `Bearer ${tokenA}`);
    expect(empListRes.status).toBe(200);
    const createdEmp = empListRes.body.data.find((m) => m.user.email === candidate1Email);
    expect(createdEmp).toBeTruthy();
    expect(createdEmp.employeeCode).toBe('EMP-0001');

    // Newly created employee logs in with default password and sees mustChangePassword: true
    const loginRes = await request(app).post('/api/v1/auth/login').send({
      email: candidate1Email,
      password: 'Welcome@123',
    });
    expect(loginRes.status).toBe(200);
    expect(loginRes.body.data.user.mustChangePassword).toBe(true);

    // Changing password clears mustChangePassword
    const empToken = loginRes.body.data.accessToken;
    const changePwRes = await request(app)
      .post('/api/v1/auth/change-password')
      .set('Authorization', `Bearer ${empToken}`)
      .send({
        currentPassword: 'Welcome@123',
        newPassword: 'MyNewPassword1',
      });
    expect(changePwRes.status).toBe(200);

    const loginAfterRes = await request(app).post('/api/v1/auth/login').send({
      email: candidate1Email,
      password: 'MyNewPassword1',
    });
    expect(loginAfterRes.status).toBe(200);
    expect(loginAfterRes.body.data.user.mustChangePassword).toBe(false);
  });

  test('Admin accepting offer supports custom default login password and PDF downloads', async () => {
    const createRes = await request(app)
      .post('/api/v1/hr-letters/offers')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        candidateName: 'Priya Designer',
        candidateEmail: candidate2Email,
        designation: 'UI Designer',
        salaryCtc: 900000,
        offerDate: '2026-12-24',
        joiningDate: '2027-02-01',
      });
    expect(createRes.status).toBe(201);
    offer2Id = createRes.body.data.id;

    const acceptRes = await request(app)
      .post(`/api/v1/hr-letters/offers/${offer2Id}/accept`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ defaultPassword: 'FirstLogin@99' });

    expect(acceptRes.status).toBe(200);
    expect(acceptRes.body.data.defaultLoginPassword).toBe('FirstLogin@99');
    expect(acceptRes.body.data.employee.employeeCode).toBe('EMP-0002');
    expect(acceptRes.body.data.joiningLetter.letterNumber).toBe('JNL-0002');

    // Login works with custom default password
    const loginRes = await request(app).post('/api/v1/auth/login').send({
      email: candidate2Email,
      password: 'FirstLogin@99',
    });
    expect(loginRes.status).toBe(200);
    expect(loginRes.body.data.user.mustChangePassword).toBe(true);

    // Download Offer Letter PDF & Joining Letter PDF
    const offerPdfRes = await request(app)
      .get(`/api/v1/hr-letters/offers/${offer1Id}/pdf`)
      .set('Authorization', `Bearer ${tokenA}`);
    expect(offerPdfRes.status).toBe(200);
    expect(offerPdfRes.headers['content-type']).toContain('application/pdf');
    expect(offerPdfRes.body.slice(0, 4).toString()).toBe('%PDF');

    const joiningPdfRes = await request(app)
      .get(`/api/v1/hr-letters/joining-letters/${joining1Id}/pdf`)
      .set('Authorization', `Bearer ${tokenA}`);
    expect(joiningPdfRes.status).toBe(200);
    expect(joiningPdfRes.headers['content-type']).toContain('application/pdf');
    expect(joiningPdfRes.body.slice(0, 4).toString()).toBe('%PDF');

    // Download Offer Letter & Joining Letter Word (.docx)
    const offerDocxRes = await request(app)
      .get(`/api/v1/hr-letters/offers/${offer1Id}/docx`)
      .set('Authorization', `Bearer ${tokenA}`)
      .responseType('blob');
    expect(offerDocxRes.status).toBe(200);
    expect(offerDocxRes.headers['content-type']).toContain('wordprocessingml');
    expect(offerDocxRes.body.slice(0, 2).toString()).toBe('PK');

    const joiningDocxRes = await request(app)
      .get(`/api/v1/hr-letters/joining-letters/${joining1Id}/docx`)
      .set('Authorization', `Bearer ${tokenA}`)
      .responseType('blob');
    expect(joiningDocxRes.status).toBe(200);
    expect(joiningDocxRes.headers['content-type']).toContain('wordprocessingml');
    expect(joiningDocxRes.body.slice(0, 2).toString()).toBe('PK');
  });

  test('Starter templates, custom company Word template upload, preview, and revert work for Offer & Joining', async () => {
    const offerSampleRes = await request(app)
      .get('/api/v1/companies/offer-template/sample')
      .set('Authorization', `Bearer ${tokenA}`)
      .responseType('blob');
    expect(offerSampleRes.status).toBe(200);
    expect(offerSampleRes.body.slice(0, 2).toString()).toBe('PK');

    const joiningSampleRes = await request(app)
      .get('/api/v1/companies/joining-template/sample')
      .set('Authorization', `Bearer ${tokenA}`)
      .responseType('blob');
    expect(joiningSampleRes.status).toBe(200);
    expect(joiningSampleRes.body.slice(0, 2).toString()).toBe('PK');

    const uploadRes = await request(app)
      .post(`/api/v1/companies/${companyAId}/offer-template`)
      .set('Authorization', `Bearer ${tokenA}`)
      .attach('template', offerSampleRes.body, 'custom_offer_format.docx');
    expect(uploadRes.status).toBe(200);
    expect(uploadRes.body.data.hasCustomOfferTemplate).toBe(true);

    const previewRes = await request(app)
      .get(`/api/v1/companies/${companyAId}/offer-template/preview`)
      .set('Authorization', `Bearer ${tokenA}`)
      .responseType('blob');
    expect(previewRes.status).toBe(200);
    expect(previewRes.body.slice(0, 2).toString()).toBe('PK');

    const revertRes = await request(app)
      .delete(`/api/v1/companies/${companyAId}/offer-template`)
      .set('Authorization', `Bearer ${tokenA}`);
    expect(revertRes.status).toBe(200);
    expect(revertRes.body.data.hasCustomOfferTemplate).toBe(false);
  });

  test('Public offer decline does not create employee and enforces cross-tenant isolation', async () => {
    const createRes = await request(app)
      .post('/api/v1/hr-letters/offers')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        candidateName: 'Declined Candidate',
        candidateEmail: candidate3Email,
        designation: 'Analyst',
        salaryCtc: 500000,
        offerDate: '2026-12-24',
        joiningDate: '2027-02-10',
      });
    expect(createRes.status).toBe(201);
    offer3Id = createRes.body.data.id;
    offer3Token = createRes.body.data.acceptanceToken;

    // Cross-tenant check: Org B cannot access Org A offer
    const crossTenantRes = await request(app)
      .get(`/api/v1/hr-letters/offers/${offer3Id}`)
      .set('Authorization', `Bearer ${tokenB}`);
    expect(crossTenantRes.status).toBe(404);

    // Candidate declines offer
    const rejectRes = await request(app)
      .post(`/api/v1/hr-letters/public/offer/${offer3Token}/reject`)
      .send({ reason: 'Accepted another role' });
    expect(rejectRes.status).toBe(200);
    expect(rejectRes.body.data.status).toBe('REJECTED');

    // No user created for declined candidate
    const user = await prisma.user.findUnique({ where: { email: candidate3Email } });
    expect(user).toBeNull();
  });
});
