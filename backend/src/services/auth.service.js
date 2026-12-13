import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { env } from '../config/env.js';
import { ROLES, USER_STATUS } from '../constants/roles.js';
import { ERROR_CODES } from '../constants/errorCodes.js';
import { ApiError } from '../utils/ApiError.js';
import { generateOpaqueToken, hashToken } from '../utils/crypto.js';
import { getEmailDeliveryConfig } from '../config/mailer.js';
import { sendPasswordResetEmail, sendVerificationEmail } from './email.service.js';

const BCRYPT_ROUNDS = 10;

export const REFRESH_COOKIE_NAME = 'eventify_refresh_token';

export function getRefreshCookieOptions() {
  return {
    httpOnly: true,
    secure: env.isProduction,
    sameSite: env.isProduction ? 'none' : 'lax',
    path: '/api/auth',
    maxAge: 7 * 24 * 60 * 60 * 1000
  };
}

export function getClearRefreshCookieOptions() {
  const options = getRefreshCookieOptions();
  delete options.maxAge;
  return options;
}

function issueTokens(user) {
  const payload = {
    sub: user._id.toString(),
    role: user.role,
    tokenVersion: user.tokenVersion,
    jti: generateOpaqueToken(16)
  };

  const accessToken = jwt.sign(payload, env.jwtAccessSecret, {
    algorithm: 'HS256',
    expiresIn: env.jwtAccessExpiresIn
  });

  const refreshToken = jwt.sign(
    {
      sub: user._id.toString(),
      tokenVersion: user.tokenVersion,
      jti: generateOpaqueToken(16)
    },
    env.jwtRefreshSecret,
    {
      algorithm: 'HS256',
      expiresIn: env.jwtRefreshExpiresIn
    }
  );

  return { accessToken, refreshToken };
}

export async function registerCustomer({ name, email, password, phone }) {
  const normalizedEmail = email.toLowerCase().trim();
  const existing = await User.findOne({ email: normalizedEmail });
  if (existing) {
    throw new ApiError(409, 'An account with this email already exists', ERROR_CODES.DUPLICATE_EMAIL);
  }

  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
  const rawVerifyToken = generateOpaqueToken(24);

  // Security rule: public registration strictly assigns CUSTOMER role
  const user = await User.create({
    name,
    email: normalizedEmail,
    passwordHash,
    phone: phone || '',
    role: ROLES.CUSTOMER,
    emailVerificationTokenHash: hashToken(rawVerifyToken),
    emailVerificationExpires: new Date(Date.now() + 24 * 60 * 60 * 1000)
  });

  const { accessToken, refreshToken } = issueTokens(user);
  user.refreshTokenHash = hashToken(refreshToken);
  await user.save();

  await sendVerificationEmail(user, rawVerifyToken);

  return {
    user: user.toJSON(),
    accessToken,
    refreshToken
  };
}

export async function loginUser({ email, password }) {
  const normalizedEmail = email.toLowerCase().trim();
  const user = await User.findOne({ email: normalizedEmail }).select('+passwordHash');
  if (!user) {
    throw new ApiError(401, 'Invalid email or password', ERROR_CODES.UNAUTHORIZED);
  }

  if (user.status === USER_STATUS.SUSPENDED) {
    user.refreshTokenHash = null;
    await user.save();
    throw new ApiError(403, 'Your account has been suspended', ERROR_CODES.FORBIDDEN);
  }

  const isPasswordValid = await bcrypt.compare(password, user.passwordHash);
  if (!isPasswordValid) {
    throw new ApiError(401, 'Invalid email or password', ERROR_CODES.UNAUTHORIZED);
  }

  const { accessToken, refreshToken } = issueTokens(user);
  user.refreshTokenHash = hashToken(refreshToken);
  await user.save();

  return {
    user: user.toJSON(),
    accessToken,
    refreshToken
  };
}

export async function rotateRefreshToken(rawRefreshToken) {
  if (!rawRefreshToken) {
    throw new ApiError(401, 'Refresh token missing', ERROR_CODES.UNAUTHORIZED);
  }

  let decoded;
  try {
    decoded = jwt.verify(rawRefreshToken, env.jwtRefreshSecret, { algorithms: ['HS256'] });
  } catch {
    throw new ApiError(401, 'Invalid or expired refresh token', ERROR_CODES.UNAUTHORIZED);
  }

  const user = await User.findById(decoded.sub).select('+refreshTokenHash');
  if (!user || !user.refreshTokenHash) {
    throw new ApiError(401, 'Refresh session not found', ERROR_CODES.UNAUTHORIZED);
  }

  if (user.status === USER_STATUS.SUSPENDED) {
    user.refreshTokenHash = null;
    await user.save();
    throw new ApiError(403, 'Your account has been suspended', ERROR_CODES.FORBIDDEN);
  }

  if (user.tokenVersion !== decoded.tokenVersion || user.refreshTokenHash !== hashToken(rawRefreshToken)) {
    user.refreshTokenHash = null;
    user.tokenVersion += 1;
    await user.save();
    throw new ApiError(401, 'Refresh token is no longer valid', ERROR_CODES.UNAUTHORIZED);
  }

  const { accessToken, refreshToken } = issueTokens(user);
  user.refreshTokenHash = hashToken(refreshToken);
  await user.save();

  return {
    user: user.toJSON(),
    accessToken,
    refreshToken
  };
}

export async function logoutUser(userId, rawRefreshToken) {
  if (userId) {
    await User.findByIdAndUpdate(userId, { refreshTokenHash: null, $inc: { tokenVersion: 1 } });
    return;
  }
  if (rawRefreshToken) {
    await User.findOneAndUpdate(
      { refreshTokenHash: hashToken(rawRefreshToken) },
      { refreshTokenHash: null, $inc: { tokenVersion: 1 } }
    );
  }
}

export async function verifyEmailToken(rawToken) {
  const user = await User.findOne({
    emailVerificationTokenHash: hashToken(rawToken),
    emailVerificationExpires: { $gt: new Date() }
  });

  if (!user) {
    throw new ApiError(400, 'Invalid or expired verification token', ERROR_CODES.VALIDATION_ERROR);
  }

  user.isEmailVerified = true;
  user.emailVerificationTokenHash = null;
  user.emailVerificationExpires = null;
  await user.save();
  return user.toJSON();
}

export async function resendVerificationEmail(userId) {
  const user = await User.findById(userId);
  if (!user) {
    throw new ApiError(404, 'User not found', ERROR_CODES.NOT_FOUND);
  }
  if (user.isEmailVerified) {
    return { alreadyVerified: true };
  }
  const rawToken = generateOpaqueToken(24);
  user.emailVerificationTokenHash = hashToken(rawToken);
  user.emailVerificationExpires = new Date(Date.now() + 24 * 60 * 60 * 1000);
  await user.save();
  await sendVerificationEmail(user, rawToken);
  return { sent: true };
}

export async function requestPasswordReset(email, { requestOrigin = '' } = {}) {
  if (!env.isTest && !getEmailDeliveryConfig().isConfigured) {
    throw new ApiError(
      503,
      'Password reset email delivery is not configured yet. Configure RESEND_API_KEY or Gmail SMTP credentials on the server.',
      ERROR_CODES.INTERNAL_ERROR
    );
  }

  const user = await User.findOne({ email: email.toLowerCase().trim() });
  if (!user) {
    return { sent: true };
  }
  const rawToken = generateOpaqueToken(24);
  user.resetPasswordTokenHash = hashToken(rawToken);
  user.resetPasswordExpires = new Date(Date.now() + 60 * 60 * 1000);
  await user.save();

  try {
    await sendPasswordResetEmail(user, rawToken, { requestOrigin });
  } catch (err) {
    user.resetPasswordTokenHash = null;
    user.resetPasswordExpires = null;
    await user.save();
    throw err;
  }

  return { sent: true };
}

export async function resetPasswordWithToken(rawToken, newPassword) {
  const user = await User.findOne({
    resetPasswordTokenHash: hashToken(rawToken),
    resetPasswordExpires: { $gt: new Date() }
  }).select('+passwordHash');

  if (!user) {
    throw new ApiError(400, 'Invalid or expired password reset token', ERROR_CODES.VALIDATION_ERROR);
  }

  user.passwordHash = await bcrypt.hash(newPassword, BCRYPT_ROUNDS);
  user.resetPasswordTokenHash = null;
  user.resetPasswordExpires = null;
  user.refreshTokenHash = null;
  user.tokenVersion += 1;
  await user.save();

  return { reset: true };
}

export async function changeUserPassword(userId, currentPassword, newPassword) {
  const user = await User.findById(userId).select('+passwordHash');
  if (!user) {
    throw new ApiError(404, 'User not found', ERROR_CODES.NOT_FOUND);
  }

  const matches = await bcrypt.compare(currentPassword, user.passwordHash);
  if (!matches) {
    throw new ApiError(401, 'Current password is incorrect', ERROR_CODES.UNAUTHORIZED);
  }

  user.passwordHash = await bcrypt.hash(newPassword, BCRYPT_ROUNDS);
  user.refreshTokenHash = null;
  user.tokenVersion += 1;
  await user.save();

  return { changed: true };
}
