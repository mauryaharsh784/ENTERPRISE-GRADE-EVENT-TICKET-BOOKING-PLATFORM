import { jest } from '@jest/globals';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import app from '../../src/app.js';
import { assertRequiredDatabase, assertRequiredSecrets, env } from '../../src/config/env.js';
import { getEmailDeliveryConfig, getMailTransporter } from '../../src/config/mailer.js';
import {
  sendEmail,
  sendPasswordResetEmail,
  resolveClientBaseUrl,
  resolveEmailFromAddress
} from '../../src/services/email.service.js';
import { getClearRefreshCookieOptions, getRefreshCookieOptions } from '../../src/services/auth.service.js';
import { ROLES } from '../../src/constants/roles.js';
import { EVENT_STATUS } from '../../src/constants/statuses.js';
import Category from '../../src/models/Category.js';
import User from '../../src/models/User.js';
import { redactSensitiveUrl } from '../../src/utils/logger.js';
import { clearTestDb, setupTestDb, teardownTestDb } from '../setup/testDb.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const uploadsDir = path.resolve(__dirname, '../../uploads');

const VALID_PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d]);
const VALID_JPEG = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46]);
const VALID_WEBP = Buffer.concat([
  Buffer.from('RIFF'),
  Buffer.from([0x10, 0x00, 0x00, 0x00]),
  Buffer.from('WEBP')
]);
const VALID_AVIF = Buffer.concat([
  Buffer.from([0x00, 0x00, 0x00, 0x18]),
  Buffer.from('ftypavif'),
  Buffer.from([0x00, 0x00, 0x00, 0x00]),
  Buffer.from('avifmif1')
]);

describe('Security Audit Priority 1 Hardening', () => {
  let organizerToken;
  let category;
  const createdUploadPaths = [];

  const trackAndAttachFields = (reqBuilder, codeSuffix = '1') => {
    const start = new Date(Date.now() + 10 * 24 * 60 * 60 * 1000).toISOString();
    const end = new Date(Date.now() + 11 * 24 * 60 * 60 * 1000).toISOString();
    return reqBuilder
      .field('eventCode', `EVT-SEC-${codeSuffix}`)
      .field('title', 'Security Hardening Summit')
      .field('description', 'Upload signature verification and auth hardening regression test.')
      .field('category', category._id.toString())
      .field('venueName', 'Cyber Arena')
      .field('venueAddress', '100 Security Blvd')
      .field('city', 'Bengaluru')
      .field('state', 'Karnataka')
      .field('country', 'India')
      .field('startDate', start)
      .field('endDate', end)
      .field('ticketPrice', '499')
      .field('totalCapacity', '100')
      .field('status', EVENT_STATUS.PUBLISHED);
  };

  beforeAll(async () => {
    await setupTestDb();
  });

  beforeEach(async () => {
    await clearTestDb();
    const passHash = await bcrypt.hash('TestPass!123', 10);
    await User.create({
      name: 'Security Organizer',
      email: 'sec-org@eventify.test',
      passwordHash: passHash,
      role: ROLES.ORGANIZER,
      organizationName: 'SecOrg',
      isEmailVerified: true
    });

    const loginRes = await request(app).post('/api/auth/login').send({
      email: 'sec-org@eventify.test',
      password: 'TestPass!123'
    });
    organizerToken = loginRes.body.data.accessToken;
    category = await Category.create({ name: 'Security', description: 'Security Events' });
  });

  afterEach(() => {
    while (createdUploadPaths.length > 0) {
      const filePath = createdUploadPaths.pop();
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }
    }
  });

  afterAll(async () => {
    await teardownTestDb();
  });

  describe('Upload Signature, Size Limits, MulterError & bannerUrl Validation', () => {
    it.each([
      ['png', VALID_PNG, 'image/png', '.png'],
      ['jpeg', VALID_JPEG, 'image/jpeg', '.jpg'],
      ['webp', VALID_WEBP, 'image/webp', '.webp'],
      ['avif', VALID_AVIF, 'image/avif', '.avif']
    ])('accepts valid %s image uploads matching magic bytes', async (label, buf, mime, ext) => {
      const req = trackAndAttachFields(
        request(app).post('/api/events').set('Authorization', `Bearer ${organizerToken}`),
        `VALID-${label.toUpperCase()}`
      ).attach('banner', buf, { filename: `banner${ext}`, contentType: mime });

      const res = await req;
      expect(res.status).toBe(201);
      expect(res.body.data.bannerUrl).toMatch(new RegExp(`^/uploads/banner-.*\\${ext}$`));
      const savedName = path.basename(res.body.data.bannerUrl);
      createdUploadPaths.push(path.join(uploadsDir, savedName));
    });

    it('rejects spoofed MIME upload when magic bytes are non-image payload', async () => {
      const spoofedPayload = Buffer.from('<script>alert("xss")</script>');
      const res = await trackAndAttachFields(
        request(app).post('/api/events').set('Authorization', `Bearer ${organizerToken}`),
        'SPOOF-TXT'
      ).attach('banner', spoofedPayload, { filename: 'banner.jpg', contentType: 'image/jpeg' });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.code).toBe('VALIDATION_ERROR');
    });

    it('rejects MIME/signature mismatch (PNG bytes labeled image/jpeg)', async () => {
      const res = await trackAndAttachFields(
        request(app).post('/api/events').set('Authorization', `Bearer ${organizerToken}`),
        'MISMATCH'
      ).attach('banner', VALID_PNG, { filename: 'fake.jpg', contentType: 'image/jpeg' });

      expect(res.status).toBe(400);
      expect(res.body.code).toBe('VALIDATION_ERROR');
    });

    it('rejects unsupported file formats such as GIF or SVG', async () => {
      const gifBuf = Buffer.from('GIF89a\x01\x00\x01\x00');
      const gifRes = await trackAndAttachFields(
        request(app).post('/api/events').set('Authorization', `Bearer ${organizerToken}`),
        'GIF'
      ).attach('banner', gifBuf, { filename: 'anim.gif', contentType: 'image/gif' });

      expect(gifRes.status).toBe(400);
      expect(gifRes.body.code).toBe('VALIDATION_ERROR');

      const svgBuf = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"></svg>');
      const svgRes = await trackAndAttachFields(
        request(app).post('/api/events').set('Authorization', `Bearer ${organizerToken}`),
        'SVG'
      ).attach('banner', svgBuf, { filename: 'vector.svg', contentType: 'image/svg+xml' });

      expect(svgRes.status).toBe(400);
      expect(svgRes.body.code).toBe('VALIDATION_ERROR');
    });

    it('rejects oversized uploads (> 5 MB) with HTTP 400', async () => {
      const oversized = Buffer.concat([VALID_PNG, Buffer.alloc(5 * 1024 * 1024 + 512, 0)]);
      const res = await trackAndAttachFields(
        request(app).post('/api/events').set('Authorization', `Bearer ${organizerToken}`),
        'OVERSIZE'
      ).attach('banner', oversized, { filename: 'huge.png', contentType: 'image/png' });

      expect(res.status).toBe(400);
      expect(res.body.code).toBe('VALIDATION_ERROR');
      expect(res.body.message).toMatch(/maximum allowed size/i);
    });

    it('maps unexpected Multer upload fields (LIMIT_UNEXPECTED_FILE) to HTTP 400', async () => {
      const res = await trackAndAttachFields(
        request(app).post('/api/events').set('Authorization', `Bearer ${organizerToken}`),
        'UNEXPECTED'
      ).attach('avatar', VALID_PNG, { filename: 'banner.png', contentType: 'image/png' });

      expect(res.status).toBe(400);
      expect(res.body.code).toBe('VALIDATION_ERROR');
    });

    it('handles malformed multipart requests gracefully with HTTP 400', async () => {
      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${organizerToken}`)
        .set('Content-Type', 'multipart/form-data; boundary=---brokenboundary')
        .send('-----brokenboundary\r\nContent-Disposition: form-data; name=""\r\n\r\ngarbage');

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });

    it('validates bannerUrl for HTTP/HTTPS URLs and safe /uploads/ paths while rejecting unsafe values', async () => {
      const start = new Date(Date.now() + 10 * 24 * 60 * 60 * 1000).toISOString();
      const end = new Date(Date.now() + 11 * 24 * 60 * 60 * 1000).toISOString();
      const basePayload = {
        eventCode: 'EVT-URL-CHECK',
        title: 'Safe Banner URL Event',
        description: 'Testing strict HTTP, HTTPS, and local upload validation on bannerUrl.',
        category: category._id.toString(),
        venueName: 'Tech Hall',
        venueAddress: '100 Main St',
        city: 'Pune',
        state: 'Maharashtra',
        country: 'India',
        startDate: start,
        endDate: end,
        ticketPrice: 100,
        totalCapacity: 50,
        status: EVENT_STATUS.PUBLISHED
      };

      for (const badUrl of [
        'javascript:alert(1)',
        'data:text/html,<script>alert(1)</script>',
        'ftp://files.example.com/banner.jpg',
        '//evil.example/image.png',
        '//uploads/banner-123.png',
        '/relative/local/path.png',
        'uploads/banner-123.png',
        '/uploads/../secret.png',
        '/uploads/../../etc/passwd.png',
        '/uploads/%2e%2e/banner.png',
        '/uploads/nested/banner.png',
        '/uploads/payload.html',
        '/uploads/vector.svg'
      ]) {
        const badRes = await request(app)
          .post('/api/events')
          .set('Authorization', `Bearer ${organizerToken}`)
          .send({ ...basePayload, bannerUrl: badUrl });
        expect(badRes.status).toBe(400);
        expect(badRes.body.code).toBe('VALIDATION_ERROR');
      }

      const httpsRes = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${organizerToken}`)
        .send({ ...basePayload, bannerUrl: 'https://images.unsplash.com/photo-1540575467063' });
      expect(httpsRes.status).toBe(201);
      expect(httpsRes.body.data.bannerUrl).toBe('https://images.unsplash.com/photo-1540575467063');

      const httpRes = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${organizerToken}`)
        .send({
          ...basePayload,
          eventCode: 'EVT-URL-HTTP',
          bannerUrl: 'http://cdn.example.com/events/banner.jpg'
        });
      expect(httpRes.status).toBe(201);
      expect(httpRes.body.data.bannerUrl).toBe('http://cdn.example.com/events/banner.jpg');

      const localPathRes = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${organizerToken}`)
        .send({
          ...basePayload,
          eventCode: 'EVT-URL-LOCAL',
          bannerUrl: '/uploads/banner-1734000000000-a1b2c3d4e5f6.png'
        });
      expect(localPathRes.status).toBe(201);
      expect(localPathRes.body.data.bannerUrl).toBe('/uploads/banner-1734000000000-a1b2c3d4e5f6.png');
    });

    it('allows organizer to update an existing event while retaining its locally stored banner without re-uploading', async () => {
      const createRes = await trackAndAttachFields(
        request(app).post('/api/events').set('Authorization', `Bearer ${organizerToken}`),
        'RETAIN-LOCAL'
      ).attach('banner', VALID_PNG, { filename: 'banner.png', contentType: 'image/png' });

      expect(createRes.status).toBe(201);
      const createdEvent = createRes.body.data;
      expect(createdEvent.bannerUrl).toMatch(/^\/uploads\/banner-.*\.png$/);
      createdUploadPaths.push(path.join(uploadsDir, path.basename(createdEvent.bannerUrl)));

      const updateRes = await request(app)
        .put(`/api/events/${createdEvent._id}`)
        .set('Authorization', `Bearer ${organizerToken}`)
        .field('title', 'Security Hardening Summit (Updated)')
        .field('bannerUrl', createdEvent.bannerUrl);

      expect(updateRes.status).toBe(200);
      expect(updateRes.body.data.title).toBe('Security Hardening Summit (Updated)');
      expect(updateRes.body.data.bannerUrl).toBe(createdEvent.bannerUrl);
    });
  });

  describe('Auth, JWT Pinning, Cookie Attributes, Secret Validation & Log Redaction', () => {
    it('clears refresh cookie with matching HttpOnly/SameSite/Path attributes on logout', async () => {
      const logoutRes = await request(app)
        .post('/api/auth/logout')
        .set('Authorization', `Bearer ${organizerToken}`);

      expect(logoutRes.status).toBe(200);
      const cookies = logoutRes.headers['set-cookie'] || [];
      const clearHeader = cookies.find((c) => c.startsWith('eventify_refresh_token='));
      expect(clearHeader).toBeDefined();
      expect(clearHeader).toMatch(/Path=\/api\/auth/i);
      expect(clearHeader).toMatch(/HttpOnly/i);
      expect(clearHeader).toMatch(/SameSite=Lax/i);
    });

    it('uses HttpOnly, Secure, SameSite=None, and /api/auth path attributes in production for cross-site cookies', () => {
      const prevProd = env.isProduction;
      env.isProduction = true;
      try {
        const setOpts = getRefreshCookieOptions();
        const clearOpts = getClearRefreshCookieOptions();
        expect(setOpts).toEqual({
          httpOnly: true,
          secure: true,
          sameSite: 'none',
          path: '/api/auth',
          maxAge: 7 * 24 * 60 * 60 * 1000
        });
        expect(clearOpts).toEqual({
          httpOnly: true,
          secure: true,
          sameSite: 'none',
          path: '/api/auth'
        });
      } finally {
        env.isProduction = prevProd;
      }
    });

    it('rejects unsigned alg:none JWT tokens under HS256 pinning', async () => {
      const algNoneToken = jwt.sign({ sub: '123', role: 'ADMIN', tokenVersion: 0 }, null, {
        algorithm: 'none'
      });

      const res = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${algNoneToken}`);

      expect(res.status).toBe(401);
      expect(res.body.code).toBe('UNAUTHORIZED');
    });

    it('applies rate limiter to GET /api/auth/verify-email/:token', async () => {
      const res = await request(app).get('/api/auth/verify-email/sample-verification-token');
      expect(res.status).toBe(400);
      expect(res.headers['ratelimit-limit']).toBeDefined();
    });

    it('rejects short or placeholder secrets in production environment validation', () => {
      expect(() =>
        assertRequiredSecrets({
          isTest: false,
          isProduction: true,
          jwtAccessSecret: 'short-secret',
          jwtRefreshSecret: 'another-valid-secret-that-is-over-32-chars',
          qrSigningSecret: 'third-valid-secret-that-is-over-32-chars'
        })
      ).toThrow(/Weak or placeholder secrets/i);

      expect(() =>
        assertRequiredSecrets({
          isTest: false,
          isProduction: true,
          jwtAccessSecret: 'replace-with-strong-access-secret',
          jwtRefreshSecret: 'another-valid-secret-that-is-over-32-chars',
          qrSigningSecret: 'third-valid-secret-that-is-over-32-chars'
        })
      ).toThrow(/Weak or placeholder secrets/i);

      expect(() =>
        assertRequiredSecrets({
          isTest: false,
          isProduction: true,
          jwtAccessSecret: 'alpha-prod-access-secret-minimum-32-characters',
          jwtRefreshSecret: 'beta-prod-refresh-secret-minimum-32-characters',
          qrSigningSecret: 'gamma-prod-qr-signing-secret-min-32-characters'
        })
      ).not.toThrow();
    });

    it('redacts verification and reset tokens in log URLs', () => {
      expect(redactSensitiveUrl('/api/auth/verify-email/secret123token')).toBe(
        '/api/auth/verify-email/[REDACTED]'
      );
      expect(redactSensitiveUrl('/api/auth/reset-password/reset999token?foo=bar')).toBe(
        '/api/auth/reset-password/[REDACTED]?foo=bar'
      );
      expect(redactSensitiveUrl('/verify-email?token=abc123&mode=web')).toBe(
        '/verify-email?token=[REDACTED]&mode=web'
      );
    });
  });

  describe('Database Enforcement & Transactional Reset Email Delivery', () => {
    it('enforces MongoDB Atlas eventify URI and rejects missing, local, or wrong database URIs', () => {
      expect(() =>
        assertRequiredDatabase({
          isTest: false,
          mongodbUri: ''
        })
      ).toThrow(/Missing required MONGODB_URI/i);

      expect(() =>
        assertRequiredDatabase({
          isTest: false,
          mongodbUri: 'mongodb://127.0.0.1:27017/eventify'
        })
      ).toThrow(/Local MongoDB fallback is disabled/i);

      expect(() =>
        assertRequiredDatabase({
          isTest: false,
          mongodbUri: 'mongodb+srv://user:pass@cluster0.example.mongodb.net/test'
        })
      ).toThrow(/must connect to the "eventify" database/i);

      expect(() =>
        assertRequiredDatabase({
          isTest: false,
          mongodbUri: 'mongodb+srv://user:pass@cluster0.example.mongodb.net/eventify?retryWrites=true'
        })
      ).not.toThrow();
    });

    it('resolves local and deployed reset URLs safely without trusting arbitrary origins', () => {
      expect(
        resolveClientBaseUrl({
          requestOrigin: 'https://evil.attacker.example',
          targetEnv: {
            clientUrl: 'https://eventify.vercel.app/',
            hasExplicitClientUrl: true,
            corsOrigins: ['https://eventify.vercel.app']
          }
        })
      ).toBe('https://eventify.vercel.app');

      expect(
        resolveClientBaseUrl({
          requestOrigin: 'https://eventify-preview.vercel.app/',
          targetEnv: {
            clientUrl: 'http://localhost:5173',
            hasExplicitClientUrl: false,
            corsOrigins: ['http://localhost:5173', 'https://eventify-preview.vercel.app']
          }
        })
      ).toBe('https://eventify-preview.vercel.app');
    });

    it('builds branded password reset email with Reset Password button and completes token reset flow', async () => {
      const info = await sendPasswordResetEmail(
        { name: 'Ada <Tester>', email: 'ada@example.com' },
        'reset-token-xyz'
      );
      const parsed = JSON.parse(info.message);
      expect(parsed.subject).toBe('Reset your Eventify password');
      expect(parsed.html).toContain('Reset Password');
      expect(parsed.html).toContain('Hi Ada &lt;Tester&gt;');
      expect(parsed.html).toContain('/reset-password/reset-token-xyz');

      const passwordHash = await bcrypt.hash('InitialPass!123', 10);
      await User.create({
        name: 'Reset Flow User',
        email: 'resetflow@example.com',
        passwordHash,
        role: ROLES.CUSTOMER,
        isEmailVerified: true
      });

      const sendMailSpy = jest.spyOn(getMailTransporter(), 'sendMail');
      const forgotRes = await request(app)
        .post('/api/auth/forgot-password')
        .send({ email: 'resetflow@example.com' });
      expect(forgotRes.status).toBe(200);
      expect(sendMailSpy).toHaveBeenCalledTimes(1);

      const sentPayload = sendMailSpy.mock.calls[0][0];
      const match = sentPayload.text.match(/\/reset-password\/([^\s]+)/);
      expect(match?.[1]).toBeTruthy();
      sendMailSpy.mockRestore();

      const resetRes = await request(app)
        .post(`/api/auth/reset-password/${match[1]}`)
        .send({ password: 'NewStrongPassword!789' });
      expect(resetRes.status).toBe(200);

      const reuseRes = await request(app)
        .post(`/api/auth/reset-password/${match[1]}`)
        .send({ password: 'AnotherPassword!789' });
      expect(reuseRes.status).toBe(400);

      const oldLogin = await request(app)
        .post('/api/auth/login')
        .send({ email: 'resetflow@example.com', password: 'InitialPass!123' });
      expect(oldLogin.status).toBe(401);

      const newLogin = await request(app)
        .post('/api/auth/login')
        .send({ email: 'resetflow@example.com', password: 'NewStrongPassword!789' });
      expect(newLogin.status).toBe(200);
    });

    it('supports Resend delivery and rejects unconfigured strict non-test email sends honestly', async () => {
      expect(
        getEmailDeliveryConfig({
          isTest: false,
          resendApiKey: '',
          smtpHost: '',
          smtpService: '',
          smtpUser: 'harsh@gmail.com',
          smtpPass: 'app-password-16ch'
        })
      ).toEqual({
        provider: 'smtp',
        isConfigured: true,
        smtpHost: 'smtp.gmail.com'
      });

      expect(
        resolveEmailFromAddress('resend', {
          hasExplicitEmailFrom: true,
          emailFrom: 'Eventify <no-reply@eventify.local>',
          smtpUser: ''
        })
      ).toBe('Eventify <onboarding@resend.dev>');

      await expect(
        sendEmail({
          to: 'user@example.com',
          subject: 'Reset your Eventify password',
          html: '<p>Reset</p>',
          text: 'Reset',
          strict: true,
          targetEnv: {
            isTest: false,
            resendApiKey: '',
            smtpHost: '',
            smtpService: '',
            smtpUser: '',
            smtpPass: '',
            emailFrom: 'Eventify <no-reply@eventify.local>'
          }
        })
      ).rejects.toMatchObject({ statusCode: 503 });

      const originalFetch = global.fetch;
      const fetchMock = jest.fn().mockResolvedValueOnce({
        ok: true,
        json: async () => ({ id: 're_email_123' })
      });
      global.fetch = fetchMock;

      try {
        const result = await sendEmail({
          to: 'user@example.com',
          subject: 'Reset your Eventify password',
          html: '<p>Reset link</p>',
          text: 'Reset link',
          strict: true,
          targetEnv: {
            isTest: false,
            resendApiKey: 're_live_mock_key',
            smtpHost: '',
            smtpService: '',
            smtpUser: '',
            smtpPass: '',
            emailFrom: 'Eventify <no-reply@eventify.local>',
            hasExplicitEmailFrom: false
          }
        });
        expect(result).toEqual({ provider: 'resend', messageId: 're_email_123' });
        expect(fetchMock).toHaveBeenCalledWith(
          'https://api.resend.com/emails',
          expect.objectContaining({
            method: 'POST',
            headers: expect.objectContaining({
              Authorization: 'Bearer re_live_mock_key'
            })
          })
        );
      } finally {
        global.fetch = originalFetch;
      }
    });
  });
});
