import nodemailer from 'nodemailer';
import { env } from './env.js';

let cachedTransporter = null;

export function getMailTransporter() {
  if (cachedTransporter) {
    return cachedTransporter;
  }

  if (!env.isTest && env.smtpHost && env.smtpUser && env.smtpPass) {
    cachedTransporter = nodemailer.createTransport({
      host: env.smtpHost,
      port: env.smtpPort,
      secure: env.smtpSecure,
      auth: {
        user: env.smtpUser,
        pass: env.smtpPass
      }
    });
    return cachedTransporter;
  }

  // Safe non-external JSON transport when SMTP is unconfigured or during automated testing
  cachedTransporter = nodemailer.createTransport({
    jsonTransport: true
  });
  return cachedTransporter;
}
