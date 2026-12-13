import nodemailer from 'nodemailer';
import { env } from './env.js';

let cachedTransporter = null;
let cachedConfigKey = '';

function isPlaceholderCredential(value = '') {
  const normalized = String(value || '').trim().toLowerCase();
  return (
    !normalized ||
    normalized.startsWith('replace-with-') ||
    normalized.startsWith('your-') ||
    normalized === 'changeme'
  );
}

export function resolveSmtpHost(targetEnv = env) {
  if (targetEnv.smtpHost) return targetEnv.smtpHost;
  if (targetEnv.smtpService?.toLowerCase() === 'gmail') return 'smtp.gmail.com';
  if (targetEnv.smtpUser?.toLowerCase().endsWith('@gmail.com')) return 'smtp.gmail.com';
  return '';
}

export function getEmailDeliveryConfig(targetEnv = env) {
  const hasResend = !isPlaceholderCredential(targetEnv.resendApiKey);
  const smtpHost = resolveSmtpHost(targetEnv);
  const hasSmtp =
    Boolean(smtpHost || targetEnv.smtpService) &&
    !isPlaceholderCredential(targetEnv.smtpUser) &&
    !isPlaceholderCredential(targetEnv.smtpPass);

  if (targetEnv.isTest) {
    return {
      provider: 'json-test',
      isConfigured: false,
      smtpHost
    };
  }

  if (hasResend) {
    return {
      provider: 'resend',
      isConfigured: true,
      smtpHost
    };
  }

  if (hasSmtp) {
    return {
      provider: 'smtp',
      isConfigured: true,
      smtpHost
    };
  }

  return {
    provider: 'unconfigured',
    isConfigured: false,
    smtpHost
  };
}

export function getMailTransporter(targetEnv = env) {
  const config = getEmailDeliveryConfig(targetEnv);
  const configKey = `${config.provider}:${config.smtpHost}:${targetEnv.smtpPort}:${targetEnv.smtpSecure}:${targetEnv.smtpUser}`;

  if (cachedTransporter && cachedConfigKey === configKey) {
    return cachedTransporter;
  }

  if (config.provider === 'smtp') {
    const transportConfig = targetEnv.smtpService
      ? {
          service: targetEnv.smtpService,
          auth: {
            user: targetEnv.smtpUser,
            pass: targetEnv.smtpPass
          }
        }
      : {
          host: config.smtpHost,
          port: targetEnv.smtpPort,
          secure: targetEnv.smtpSecure,
          auth: {
            user: targetEnv.smtpUser,
            pass: targetEnv.smtpPass
          }
        };

    cachedTransporter = nodemailer.createTransport(transportConfig);
    cachedConfigKey = configKey;
    return cachedTransporter;
  }

  // Safe non-external JSON transport reserved strictly for automated tests
  cachedTransporter = nodemailer.createTransport({
    jsonTransport: true
  });
  cachedConfigKey = configKey;
  return cachedTransporter;
}
