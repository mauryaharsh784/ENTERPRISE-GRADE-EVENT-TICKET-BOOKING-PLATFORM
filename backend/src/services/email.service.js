import { getEmailDeliveryConfig, getMailTransporter } from '../config/mailer.js';
import { env } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';
import { ERROR_CODES } from '../constants/errorCodes.js';
import { logger } from '../utils/logger.js';

function escapeHtml(value = '') {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function resolveClientBaseUrl({ requestOrigin = '', targetEnv = env } = {}) {
  const normalizedRequestOrigin = String(requestOrigin || '').trim().replace(/\/+$/, '');
  const isTrustedRequestOrigin =
    Boolean(normalizedRequestOrigin) &&
    targetEnv.corsOrigins.includes(normalizedRequestOrigin);

  // Prefer explicit configured CLIENT_URL in env unless it is unset/localhost while a trusted deployed origin initiated the request
  const configuredUrl = String(targetEnv.clientUrl || '').trim().replace(/\/+$/, '');
  const isLocalConfigured = /^https?:\/\/(?:localhost|127\.0\.0\.1)(?::\d+)?$/i.test(configuredUrl);

  if (isTrustedRequestOrigin && (!targetEnv.hasExplicitClientUrl || isLocalConfigured)) {
    return normalizedRequestOrigin;
  }
  return configuredUrl || 'http://localhost:5173';
}

export function resolveEmailFromAddress(provider, targetEnv = env) {
  const configuredFrom = String(targetEnv.emailFrom || '').trim();
  const isPlaceholderFrom =
    !configuredFrom || /@eventify\.local\b/i.test(configuredFrom);

  if (targetEnv.hasExplicitEmailFrom && !isPlaceholderFrom) {
    return configuredFrom;
  }
  if (provider === 'smtp' && targetEnv.smtpUser) {
    return `Eventify <${targetEnv.smtpUser}>`;
  }
  if (provider === 'resend') {
    return 'Eventify <onboarding@resend.dev>';
  }
  return configuredFrom || 'Eventify <no-reply@eventify.local>';
}

async function sendViaResend({ from, to, subject, html, text, attachments = [], targetEnv = env }) {
  const payload = {
    from,
    to: Array.isArray(to) ? to : [to],
    subject,
    html,
    text
  };

  if (attachments.length > 0) {
    payload.attachments = attachments
      .filter((item) => item?.filename && item?.content)
      .map((item) => ({
        filename: item.filename,
        content: Buffer.isBuffer(item.content)
          ? item.content.toString('base64')
          : Buffer.from(item.content).toString('base64')
      }));
  }

  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${targetEnv.resendApiKey}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(10000)
  });

  if (!response.ok) {
    let detail = `Resend API responded with HTTP ${response.status}`;
    try {
      const errorBody = await response.json();
      if (errorBody?.message) {
        detail = errorBody.message;
      }
    } catch {
      // ignore non-JSON error body
    }
    throw new Error(detail);
  }

  const data = await response.json();
  return {
    provider: 'resend',
    messageId: data?.id || null
  };
}

export async function sendEmail({
  to,
  subject,
  html,
  text,
  attachments = [],
  strict = false,
  targetEnv = env
}) {
  const deliveryConfig = getEmailDeliveryConfig(targetEnv);

  if (!targetEnv.isTest && !deliveryConfig.isConfigured) {
    const errMessage =
      'Email delivery service is not configured. Set RESEND_API_KEY or SMTP credentials in backend/.env.';
    logger.warn('Email skipped because delivery provider is unconfigured', { subject });
    if (strict) {
      throw new ApiError(503, errMessage, ERROR_CODES.INTERNAL_ERROR);
    }
    return null;
  }

  const from = resolveEmailFromAddress(deliveryConfig.provider, targetEnv);

  try {
    if (deliveryConfig.provider === 'resend') {
      const info = await sendViaResend({ from, to, subject, html, text, attachments, targetEnv });
      logger.info('Transactional email delivered via Resend', {
        subject,
        messageId: info.messageId
      });
      return info;
    }

    const transporter = getMailTransporter(targetEnv);
    const info = await transporter.sendMail({
      from,
      to,
      subject,
      html,
      text,
      attachments
    });

    if (deliveryConfig.provider === 'smtp') {
      logger.info('Transactional email delivered via SMTP', {
        subject,
        messageId: info?.messageId || null
      });
    }

    return info;
  } catch (err) {
    logger.error('Failed to send email', {
      provider: deliveryConfig.provider,
      subject,
      error: err.message
    });
    if (strict) {
      throw new ApiError(
        502,
        'Unable to deliver password reset email right now. Please try again shortly.',
        ERROR_CODES.INTERNAL_ERROR
      );
    }
    return null;
  }
}

export async function sendVerificationEmail(user, rawToken, { requestOrigin = '' } = {}) {
  const baseUrl = resolveClientBaseUrl({ requestOrigin });
  const verifyUrl = `${baseUrl}/verify-email?token=${encodeURIComponent(rawToken)}`;
  const safeName = escapeHtml(user.name || 'there');

  return sendEmail({
    to: user.email,
    subject: 'Verify your Eventify account',
    text: `Welcome to Eventify, ${user.name}! Verify your email using this link: ${verifyUrl}`,
    html: `<p>Welcome to <strong>Eventify</strong>, ${safeName}!</p><p>Please verify your email by clicking <a href="${verifyUrl}">Verify Email</a>.</p>`
  });
}

export async function sendPasswordResetEmail(user, rawToken, { requestOrigin = '' } = {}) {
  const baseUrl = resolveClientBaseUrl({ requestOrigin });
  const resetUrl = `${baseUrl}/reset-password/${encodeURIComponent(rawToken)}`;
  const safeName = escapeHtml(user.name || 'there');

  const html = `
<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Reset your Eventify password</title>
  </head>
  <body style="margin:0;padding:24px;background-color:#F8FAFC;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#111827;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;margin:0 auto;background-color:#FFFFFF;border:1px solid #E5E7EB;border-radius:16px;overflow:hidden;">
      <tr>
        <td style="padding:24px 32px;border-bottom:1px solid #E5E7EB;background-color:#FFFFFF;">
          <span style="display:inline-block;padding:6px 12px;border-radius:999px;background-color:#F3F1FF;color:#6D4AFF;font-weight:700;font-size:13px;letter-spacing:0.06em;">EVENTIFY</span>
        </td>
      </tr>
      <tr>
        <td style="padding:32px;">
          <h1 style="margin:0 0 12px;font-size:22px;line-height:1.3;color:#111827;">Reset your password</h1>
          <p style="margin:0 0 16px;font-size:15px;line-height:1.6;color:#475569;">Hi ${safeName},</p>
          <p style="margin:0 0 24px;font-size:15px;line-height:1.6;color:#475569;">
            We received a request to reset the password for your Eventify account. Click the button below to choose a new password. This link remains valid for <strong>1 hour</strong>.
          </p>
          <table role="presentation" cellspacing="0" cellpadding="0" style="margin:0 0 24px;">
            <tr>
              <td style="border-radius:12px;background-color:#6D4AFF;">
                <a href="${resetUrl}" target="_blank" rel="noopener noreferrer" style="display:inline-block;padding:13px 24px;color:#FFFFFF;font-size:15px;font-weight:600;text-decoration:none;border-radius:12px;">
                  Reset Password
                </a>
              </td>
            </tr>
          </table>
          <p style="margin:0 0 8px;font-size:13px;line-height:1.5;color:#64748B;">
            If the button does not work, copy and paste this link into your browser:
          </p>
          <p style="margin:0 0 20px;font-size:12px;line-height:1.5;word-break:break-all;color:#6D4AFF;">
            <a href="${resetUrl}" target="_blank" rel="noopener noreferrer" style="color:#6D4AFF;text-decoration:underline;">${resetUrl}</a>
          </p>
          <p style="margin:0;padding-top:16px;border-top:1px solid #E5E7EB;font-size:12px;line-height:1.5;color:#64748B;">
            If you did not request a password reset, you can safely ignore this email and your current password will remain unchanged.
          </p>
        </td>
      </tr>
    </table>
  </body>
</html>`.trim();

  const text = [
    `Hi ${user.name || 'there'},`,
    '',
    'We received a request to reset your Eventify password.',
    'Open this link within 1 hour to choose a new password:',
    resetUrl,
    '',
    'If you did not request this change, you can safely ignore this email.'
  ].join('\n');

  return sendEmail({
    to: user.email,
    subject: 'Reset your Eventify password',
    text,
    html,
    strict: true
  });
}

export async function sendBookingConfirmationEmail(user, booking, event, attachments = []) {
  return sendEmail({
    to: user.email,
    subject: `Booking Confirmed: ${event.title} (${booking.bookingReference})`,
    text: `Your booking ${booking.bookingReference} for ${event.title} (${booking.quantity} ticket(s)) is confirmed!`,
    html: `<h2>Booking Confirmed</h2><p>Reference: <strong>${booking.bookingReference}</strong></p><p>Event: ${event.title}</p><p>Quantity: ${booking.quantity}</p><p>Total Paid: INR ${booking.totalAmount}</p>`,
    attachments
  });
}

export async function sendBookingCancellationEmail(user, booking, event) {
  return sendEmail({
    to: user.email,
    subject: `Booking Cancelled: ${event.title} (${booking.bookingReference})`,
    text: `Your booking ${booking.bookingReference} for ${event.title} has been cancelled.`,
    html: `<h2>Booking Cancelled</h2><p>Reference: <strong>${booking.bookingReference}</strong></p><p>Event: ${event.title}</p><p>Status: ${booking.status}</p>`
  });
}
