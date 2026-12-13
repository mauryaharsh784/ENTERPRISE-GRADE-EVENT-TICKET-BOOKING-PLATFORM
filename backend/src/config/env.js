import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const backendRoot = path.resolve(__dirname, '../..');

if (process.env.NODE_ENV === 'test') {
  dotenv.config({ path: path.join(backendRoot, '.env.test'), quiet: true });
}
dotenv.config({ path: path.join(backendRoot, '.env'), quiet: true });

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  isProduction: process.env.NODE_ENV === 'production',
  isTest: process.env.NODE_ENV === 'test',
  port: Number.parseInt(process.env.PORT || '5000', 10),
  clientUrl: (process.env.CLIENT_URL || 'http://localhost:5173').trim().replace(/\/+$/, ''),
  hasExplicitClientUrl: Boolean((process.env.CLIENT_URL || '').trim()),
  corsOrigins: (
    process.env.CORS_ORIGINS ||
    process.env.CLIENT_URL ||
    'http://localhost:5173,http://127.0.0.1:5173'
  )
    .split(',')
    .map((origin) => origin.trim().replace(/\/+$/, ''))
    .filter(Boolean),
  mongodbUri: (process.env.MONGODB_URI || '').trim(),
  mongodbTestUri: (process.env.MONGODB_TEST_URI || 'mongodb://127.0.0.1:27017/eventify_test').trim(),
  mongodbUseTransactions: process.env.MONGODB_USE_TRANSACTIONS || 'auto',
  jwtAccessSecret:
    process.env.JWT_ACCESS_SECRET ||
    (process.env.NODE_ENV === 'test' ? 'test-access-secret-key-at-least-32-chars' : ''),
  jwtRefreshSecret:
    process.env.JWT_REFRESH_SECRET ||
    (process.env.NODE_ENV === 'test' ? 'test-refresh-secret-key-at-least-32-chars' : ''),
  jwtAccessExpiresIn: process.env.JWT_ACCESS_EXPIRES_IN || '15m',
  jwtRefreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d',
  qrSigningSecret:
    process.env.QR_SIGNING_SECRET ||
    (process.env.NODE_ENV === 'test' ? 'test-qr-signing-secret-32-characters' : ''),
  razorpayKeyId: process.env.RAZORPAY_KEY_ID || '',
  razorpayKeySecret: process.env.RAZORPAY_KEY_SECRET || '',
  razorpayWebhookSecret: process.env.RAZORPAY_WEBHOOK_SECRET || '',
  resendApiKey: (process.env.RESEND_API_KEY || '').trim(),
  smtpService: (process.env.SMTP_SERVICE || '').trim(),
  smtpHost: (process.env.SMTP_HOST || '').trim(),
  smtpPort: Number.parseInt(process.env.SMTP_PORT || '587', 10),
  smtpSecure: process.env.SMTP_SECURE === 'true',
  smtpUser: (process.env.SMTP_USER || '').trim(),
  smtpPass: process.env.SMTP_PASS || '',
  emailFrom: (process.env.EMAIL_FROM || 'Eventify <no-reply@eventify.local>').trim(),
  hasExplicitEmailFrom: Boolean((process.env.EMAIL_FROM || '').trim()),
  cloudinaryCloudName: process.env.CLOUDINARY_CLOUD_NAME || '',
  cloudinaryApiKey: process.env.CLOUDINARY_API_KEY || '',
  cloudinaryApiSecret: process.env.CLOUDINARY_API_SECRET || '',
  bookingReservationMinutes: Number.parseInt(process.env.BOOKING_RESERVATION_MINUTES || '15', 10)
};

const KNOWN_PLACEHOLDER_SECRETS = new Set([
  'replace-with-strong-access-secret',
  'replace-with-strong-refresh-secret',
  'replace-with-strong-qr-secret',
  'test-access-secret-key-at-least-32-chars',
  'test-refresh-secret-key-at-least-32-chars',
  'test-qr-signing-secret-32-characters',
  'changeme',
  'secret',
  'default'
]);

export function assertRequiredSecrets(targetEnv = env) {
  if (targetEnv.isTest) return;

  const secretFields = [
    ['JWT_ACCESS_SECRET', targetEnv.jwtAccessSecret],
    ['JWT_REFRESH_SECRET', targetEnv.jwtRefreshSecret],
    ['QR_SIGNING_SECRET', targetEnv.qrSigningSecret]
  ];

  const missing = secretFields.filter(([, val]) => !val).map(([name]) => name);
  if (missing.length > 0) {
    throw new Error(`Missing required environment variables: ${missing.join(', ')}`);
  }

  if (targetEnv.isProduction) {
    const weakOrPlaceholder = secretFields
      .filter(([, val]) => {
        const normalized = String(val).trim();
        return (
          normalized.length < 32 ||
          KNOWN_PLACEHOLDER_SECRETS.has(normalized.toLowerCase()) ||
          normalized.toLowerCase().startsWith('replace-with-')
        );
      })
      .map(([name]) => name);

    if (weakOrPlaceholder.length > 0) {
      throw new Error(
        `Weak or placeholder secrets are forbidden in production (>= 32 chars required): ${weakOrPlaceholder.join(', ')}`
      );
    }
  }
}

export function extractMongoDbName(uri = '') {
  const normalized = String(uri || '').trim();
  if (!normalized) return '';
  try {
    const parsed = new URL(
      normalized.replace(/^mongodb\+srv:/i, 'https:').replace(/^mongodb:/i, 'http:')
    );
    return parsed.pathname.replace(/^\/+/, '').split('/')[0] || '';
  } catch {
    return '';
  }
}

export function assertRequiredDatabase(targetEnv = env) {
  if (targetEnv.isTest) return;

  const uri = String(targetEnv.mongodbUri || '').trim();
  if (!uri) {
    throw new Error(
      'Missing required MONGODB_URI in backend/.env. Local MongoDB fallback is disabled; configure MongoDB Atlas for the eventify database.'
    );
  }

  if (
    /^mongodb(?:\+srv)?:\/\/(?:[^/@]+@)?(?:localhost|127\.0\.0\.1|0\.0\.0\.0)(?::\d+)?(?:\/|\?|$)/i.test(
      uri
    )
  ) {
    throw new Error(
      'Local MongoDB fallback is disabled for application runtime; MONGODB_URI must connect to MongoDB Atlas.'
    );
  }

  const dbName = extractMongoDbName(uri);
  if (dbName && dbName !== 'eventify') {
    throw new Error(
      `MONGODB_URI must connect to the "eventify" database rather than "${dbName}".`
    );
  }
}
