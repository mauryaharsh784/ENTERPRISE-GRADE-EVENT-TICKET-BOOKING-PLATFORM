import { getMailTransporter } from '../config/mailer.js';
import { env } from '../config/env.js';
import { logger } from '../utils/logger.js';

export async function sendEmail({ to, subject, html, text, attachments = [] }) {
  try {
    const transporter = getMailTransporter();
    const info = await transporter.sendMail({
      from: env.emailFrom,
      to,
      subject,
      html,
      text,
      attachments
    });
    return info;
  } catch (err) {
    logger.error('Failed to send email', { to, subject, error: err.message });
    return null;
  }
}

export async function sendVerificationEmail(user, rawToken) {
  const verifyUrl = `${env.clientUrl}/verify-email?token=${rawToken}`;
  return sendEmail({
    to: user.email,
    subject: 'Verify your Eventify account',
    text: `Welcome to Eventify, ${user.name}! Verify your email using this link: ${verifyUrl}`,
    html: `<p>Welcome to <strong>Eventify</strong>, ${user.name}!</p><p>Please verify your email by clicking <a href="${verifyUrl}">Verify Email</a>.</p>`
  });
}

export async function sendPasswordResetEmail(user, rawToken) {
  const resetUrl = `${env.clientUrl}/reset-password/${rawToken}`;
  return sendEmail({
    to: user.email,
    subject: 'Reset your Eventify password',
    text: `Reset your Eventify password using this link (valid for 1 hour): ${resetUrl}`,
    html: `<p>Hello ${user.name},</p><p>Use this link to reset your password (valid for 1 hour): <a href="${resetUrl}">Reset Password</a></p>`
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
