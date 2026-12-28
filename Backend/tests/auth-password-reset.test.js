const request = require('supertest');
const app = require('../src/server');
const prisma = require('../src/config/prisma');

describe('Password Reset & Change Password Flow', () => {
  const email = `pw_reset_${Date.now()}@test.com`;
  const initialPassword = 'Password123';
  const resetNewPassword = 'NewPassword456';
  const changedNewPassword = 'FinalPassword789';

  let userId;
  let initialRefreshToken;
  let resetToken;

  beforeAll(async () => {
    const res = await request(app)
      .post('/api/v1/auth/register')
      .send({
        organizationName: `Reset Test Org ${Date.now()}`,
        ownerName: 'Reset Test User',
        email,
        phone: '+919876543210',
        password: initialPassword,
      });

    expect(res.status).toBe(201);
    userId = res.body.data.user.id;
    initialRefreshToken = res.body.data.refreshToken;
  });

  afterAll(async () => {
    if (userId) {
      await prisma.passwordResetToken.deleteMany({ where: { userId } });
      await prisma.refreshToken.deleteMany({ where: { userId } });
      await prisma.user.deleteMany({ where: { id: userId } });
    }
    await prisma.$disconnect();
  });

  test('POST /forgot-password rejects invalid email format', async () => {
    const res = await request(app)
      .post('/api/v1/auth/forgot-password')
      .send({ email: 'not-an-email' });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  test('POST /forgot-password returns generic 200 without token for unknown email', async () => {
    const res = await request(app)
      .post('/api/v1/auth/forgot-password')
      .send({ email: 'nobody_here@nonexistent.example' });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data).toBeNull();
  });

  test('POST /forgot-password creates a hashed reset token for active user', async () => {
    const res = await request(app)
      .post('/api/v1/auth/forgot-password')
      .send({ email: email.toUpperCase() });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.devResetToken).toBeTruthy();
    resetToken = res.body.data.devResetToken;

    const storedTokens = await prisma.passwordResetToken.findMany({
      where: { userId, used: false },
    });
    expect(storedTokens.length).toBe(1);
    expect(storedTokens[0].tokenHash).not.toBe(resetToken);
  });

  test('POST /reset-password rejects weak password', async () => {
    const res = await request(app)
      .post('/api/v1/auth/reset-password')
      .send({ token: resetToken, newPassword: 'weak' });

    expect(res.status).toBe(422);
    expect(res.body.success).toBe(false);
  });

  test('POST /reset-password rejects invalid token', async () => {
    const res = await request(app)
      .post('/api/v1/auth/reset-password')
      .send({ token: 'invalid-token-value', newPassword: resetNewPassword });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  test('POST /reset-password updates password, revokes refresh tokens, and prevents token reuse', async () => {
    const res = await request(app)
      .post('/api/v1/auth/reset-password')
      .send({ token: resetToken, newPassword: resetNewPassword });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);

    // Old password fails
    const oldLogin = await request(app)
      .post('/api/v1/auth/login')
      .send({ email, password: initialPassword });
    expect(oldLogin.status).toBe(401);

    // New password succeeds
    const newLogin = await request(app)
      .post('/api/v1/auth/login')
      .send({ email, password: resetNewPassword });
    expect(newLogin.status).toBe(200);

    // Old refresh token was revoked
    const refreshRes = await request(app)
      .post('/api/v1/auth/refresh-token')
      .send({ refreshToken: initialRefreshToken });
    expect(refreshRes.status).toBe(401);

    // Reset token cannot be reused
    const reuseRes = await request(app)
      .post('/api/v1/auth/reset-password')
      .send({ token: resetToken, newPassword: changedNewPassword });
    expect(reuseRes.status).toBe(400);
  });

  test('POST /change-password requires auth, validates current password, and updates password', async () => {
    const unauthRes = await request(app)
      .post('/api/v1/auth/change-password')
      .send({ currentPassword: resetNewPassword, newPassword: changedNewPassword });
    expect(unauthRes.status).toBe(401);

    const loginRes = await request(app)
      .post('/api/v1/auth/login')
      .send({ email, password: resetNewPassword });
    const accessToken = loginRes.body.data.accessToken;

    const wrongCurrentRes = await request(app)
      .post('/api/v1/auth/change-password')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ currentPassword: 'WrongPassword1', newPassword: changedNewPassword });
    expect(wrongCurrentRes.status).toBe(400);

    const changeRes = await request(app)
      .post('/api/v1/auth/change-password')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ currentPassword: resetNewPassword, newPassword: changedNewPassword });
    expect(changeRes.status).toBe(200);

    const finalLogin = await request(app)
      .post('/api/v1/auth/login')
      .send({ email, password: changedNewPassword });
    expect(finalLogin.status).toBe(200);
  });
});
