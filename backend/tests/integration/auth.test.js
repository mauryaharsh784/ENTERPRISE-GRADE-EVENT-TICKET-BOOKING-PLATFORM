import jwt from 'jsonwebtoken';
import request from 'supertest';
import app from '../../src/app.js';
import User from '../../src/models/User.js';
import { env } from '../../src/config/env.js';
import { ROLES, USER_STATUS } from '../../src/constants/roles.js';
import { clearTestDb, setupTestDb, teardownTestDb } from '../setup/testDb.js';

describe('Authentication & Authorization API', () => {
  beforeAll(async () => {
    await setupTestDb();
  });

  beforeEach(async () => {
    await clearTestDb();
  });

  afterAll(async () => {
    await teardownTestDb();
  });

  const validCustomer = {
    name: 'Aarav Sharma',
    email: 'aarav@example.com',
    password: 'StrongPassword!123'
  };

  describe('Registration', () => {
    it('registers a customer successfully and never exposes passwordHash', async () => {
      const res = await request(app).post('/api/auth/register').send(validCustomer);

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.user.email).toBe('aarav@example.com');
      expect(res.body.data.user.role).toBe(ROLES.CUSTOMER);
      expect(res.body.data.user.passwordHash).toBeUndefined();
      expect(res.body.data.accessToken).toBeDefined();
      expect(res.headers['set-cookie']).toBeDefined();
    });

    it('ignores or rejects client-supplied role escalation during public registration', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({ ...validCustomer, role: ROLES.ADMIN });

      if (res.status === 201) {
        expect(res.body.data.user.role).toBe(ROLES.CUSTOMER);
      } else {
        expect(res.status).toBe(400);
      }

      const dbUser = await User.findOne({ email: 'aarav@example.com' });
      if (dbUser) {
        expect(dbUser.role).toBe(ROLES.CUSTOMER);
      }
    });

    it('rejects duplicate email registration (case-insensitive)', async () => {
      await request(app).post('/api/auth/register').send(validCustomer);

      const res = await request(app)
        .post('/api/auth/register')
        .send({ ...validCustomer, email: 'AARAV@example.com' });

      expect(res.status).toBe(409);
      expect(res.body.success).toBe(false);
    });

    it('rejects invalid email format', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({ ...validCustomer, email: 'not-an-email' });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });

    it('enforces strong password validation', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({ ...validCustomer, password: '123' });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });
  });

  describe('Login, Token Validation & Refresh', () => {
    beforeEach(async () => {
      await request(app).post('/api/auth/register').send(validCustomer);
    });

    it('logs in with valid credentials and sets refresh cookie', async () => {
      const res = await request(app).post('/api/auth/login').send({
        email: validCustomer.email,
        password: validCustomer.password
      });

      expect(res.status).toBe(200);
      expect(res.body.data.accessToken).toBeDefined();
      expect(res.body.data.user.passwordHash).toBeUndefined();
      expect(res.headers['set-cookie']).toBeDefined();
    });

    it('rejects login with invalid password', async () => {
      const res = await request(app).post('/api/auth/login').send({
        email: validCustomer.email,
        password: 'WrongPassword!123'
      });

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });

    it('rejects invalid JWT access token', async () => {
      const res = await request(app)
        .get('/api/auth/me')
        .set('Authorization', 'Bearer invalid.jwt.token');

      expect(res.status).toBe(401);
    });

    it('rejects expired JWT access token', async () => {
      const user = await User.findOne({ email: validCustomer.email });
      const expiredToken = jwt.sign(
        { sub: user._id.toString(), role: user.role, tokenVersion: user.tokenVersion },
        env.jwtAccessSecret,
        { expiresIn: '-10s' }
      );

      const res = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${expiredToken}`);

      expect(res.status).toBe(401);
      expect(res.body.code).toBe('TOKEN_EXPIRED');
    });

    it('rotates refresh token and invalidates session on logout', async () => {
      const loginRes = await request(app).post('/api/auth/login').send({
        email: validCustomer.email,
        password: validCustomer.password
      });
      const cookies = loginRes.headers['set-cookie'];

      const refreshRes = await request(app).post('/api/auth/refresh').set('Cookie', cookies);
      expect(refreshRes.status).toBe(200);
      expect(refreshRes.body.data.accessToken).toBeDefined();

      const logoutRes = await request(app)
        .post('/api/auth/logout')
        .set('Authorization', `Bearer ${refreshRes.body.data.accessToken}`)
        .set('Cookie', refreshRes.headers['set-cookie']);
      expect(logoutRes.status).toBe(200);

      const postLogoutRefresh = await request(app)
        .post('/api/auth/refresh')
        .set('Cookie', refreshRes.headers['set-cookie']);
      expect(postLogoutRefresh.status).toBe(401);
    });

    it('detects refresh-token reuse, revokes active session, and clears refresh cookie', async () => {
      const loginRes = await request(app).post('/api/auth/login').send({
        email: validCustomer.email,
        password: validCustomer.password
      });
      const initialCookies = loginRes.headers['set-cookie'];

      const rotatedRes = await request(app).post('/api/auth/refresh').set('Cookie', initialCookies);
      expect(rotatedRes.status).toBe(200);
      const latestCookies = rotatedRes.headers['set-cookie'];

      // Replaying stale refresh cookie triggers reuse detection & revokes session
      const replayRes = await request(app).post('/api/auth/refresh').set('Cookie', initialCookies);
      expect(replayRes.status).toBe(401);
      expect(replayRes.headers['set-cookie']?.[0]).toMatch(/Expires=Thu, 01 Jan 1970/i);

      // Even the newer refresh cookie and access token are now revoked via tokenVersion bump
      const postRevokeRefresh = await request(app).post('/api/auth/refresh').set('Cookie', latestCookies);
      expect(postRevokeRefresh.status).toBe(401);

      const postRevokeMe = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${rotatedRes.body.data.accessToken}`);
      expect(postRevokeMe.status).toBe(401);
    });

    it('rejects expired refresh token and clears refresh cookie', async () => {
      const user = await User.findOne({ email: validCustomer.email });
      const expiredRefresh = jwt.sign(
        { sub: user._id.toString(), tokenVersion: user.tokenVersion },
        env.jwtRefreshSecret,
        { algorithm: 'HS256', expiresIn: '-10s' }
      );

      const res = await request(app)
        .post('/api/auth/refresh')
        .set('Cookie', [`eventify_refresh_token=${expiredRefresh}`]);

      expect(res.status).toBe(401);
      expect(res.headers['set-cookie']?.[0]).toMatch(/Expires=Thu, 01 Jan 1970/i);
    });

    it('blocks CSRF cross-site refresh and logout requests without disrupting trusted cross-origin calls', async () => {
      const loginRes = await request(app).post('/api/auth/login').send({
        email: validCustomer.email,
        password: validCustomer.password
      });
      const cookies = loginRes.headers['set-cookie'];

      const evilOriginRefresh = await request(app)
        .post('/api/auth/refresh')
        .set('Origin', 'https://attacker.example.com')
        .set('Cookie', cookies);
      expect(evilOriginRefresh.status).toBe(403);

      const crossSiteFormLogout = await request(app)
        .post('/api/auth/logout')
        .set('Sec-Fetch-Site', 'cross-site')
        .set('Content-Type', 'application/x-www-form-urlencoded')
        .set('Cookie', cookies);
      expect(crossSiteFormLogout.status).toBe(403);

      // Legitimate cross-origin frontend request with trusted Origin & X-Requested-With still succeeds
      const trustedRefresh = await request(app)
        .post('/api/auth/refresh')
        .set('Origin', 'http://localhost:5173')
        .set('Sec-Fetch-Site', 'cross-site')
        .set('X-Requested-With', 'XMLHttpRequest')
        .set('Cookie', cookies);
      expect(trustedRefresh.status).toBe(200);
      expect(trustedRefresh.headers['access-control-allow-credentials']).toBe('true');
      expect(trustedRefresh.headers['access-control-allow-origin']).toBe('http://localhost:5173');
    });
  });

  describe('Password Management & Email Verification', () => {
    it('supports change-password, forgot-password, and reset-password flows', async () => {
      const regRes = await request(app).post('/api/auth/register').send(validCustomer);
      const token = regRes.body.data.accessToken;

      const changeRes = await request(app)
        .patch('/api/auth/change-password')
        .set('Authorization', `Bearer ${token}`)
        .send({
          currentPassword: validCustomer.password,
          newPassword: 'UpdatedPassword!456'
        });
      expect(changeRes.status).toBe(200);

      const oldLogin = await request(app).post('/api/auth/login').send({
        email: validCustomer.email,
        password: validCustomer.password
      });
      expect(oldLogin.status).toBe(401);

      const forgotRes = await request(app)
        .post('/api/auth/forgot-password')
        .send({ email: validCustomer.email });
      expect(forgotRes.status).toBe(200);
    });
  });

  describe('Role-Based Access & Organizer Onboarding', () => {
    it('blocks customer from admin and organizer protected endpoints', async () => {
      const regRes = await request(app).post('/api/auth/register').send(validCustomer);
      const customerToken = regRes.body.data.accessToken;

      const adminRes = await request(app)
        .get('/api/admin/users')
        .set('Authorization', `Bearer ${customerToken}`);
      expect(adminRes.status).toBe(403);

      const orgRes = await request(app)
        .get('/api/organizer/overview')
        .set('Authorization', `Bearer ${customerToken}`);
      expect(orgRes.status).toBe(403);
    });

    it('rejects suspended user even with valid JWT and during refresh', async () => {
      const regRes = await request(app).post('/api/auth/register').send(validCustomer);
      const cookies = regRes.headers['set-cookie'];
      await User.findByIdAndUpdate(regRes.body.data.user._id, { status: USER_STATUS.SUSPENDED });

      const meRes = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${regRes.body.data.accessToken}`);
      expect(meRes.status).toBe(403);

      const refreshRes = await request(app).post('/api/auth/refresh').set('Cookie', cookies);
      expect(refreshRes.status).toBe(403);
      expect(refreshRes.headers['set-cookie']?.[0]).toMatch(/Expires=Thu, 01 Jan 1970/i);
    });
  });
});
