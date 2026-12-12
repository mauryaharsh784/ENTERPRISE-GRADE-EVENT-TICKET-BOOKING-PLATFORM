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
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  corsOrigins: (
    process.env.CORS_ORIGINS ||
    process.env.CLIENT_URL ||
    'http://localhost:5173,http://127.0.0.1:5173'
  )
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),
  mongodbUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/eventify',
  mongodbTestUri: process.env.MONGODB_TEST_URI || 'mongodb://127.0.0.1:27017/eventify_test',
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
  smtpHost: process.env.SMTP_HOST || '',
  smtpPort: Number.parseInt(process.env.SMTP_PORT || '587', 10),
  smtpSecure: process.env.SMTP_SECURE === 'true',
  smtpUser: process.env.SMTP_USER || '',
  smtpPass: process.env.SMTP_PASS || '',
  emailFrom: process.env.EMAIL_FROM || 'Eventify <no-reply@eventify.local>',
  cloudinaryCloudName: process.env.CLOUDINARY_CLOUD_NAME || '',
  cloudinaryApiKey: process.env.CLOUDINARY_API_KEY || '',
  cloudinaryApiSecret: process.env.CLOUDINARY_API_SECRET || '',
  bookingReservationMinutes: Number.parseInt(process.env.BOOKING_RESERVATION_MINUTES || '15', 10)
};

export function assertRequiredSecrets() {
  if (env.isTest) return;
  const missing = [];
  if (!env.jwtAccessSecret) missing.push('JWT_ACCESS_SECRET');
  if (!env.jwtRefreshSecret) missing.push('JWT_REFRESH_SECRET');
  if (!env.qrSigningSecret) missing.push('QR_SIGNING_SECRET');
  if (missing.length > 0) {
    throw new Error(`Missing required environment variables: ${missing.join(', ')}`);
  }
}
