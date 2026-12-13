import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { env } from '../config/env.js';
import { USER_STATUS } from '../constants/roles.js';
import { ERROR_CODES } from '../constants/errorCodes.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

function extractBearerToken(req) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    return null;
  }
  return header.slice(7).trim();
}

export const authenticate = asyncHandler(async (req, _res, next) => {
  const token = extractBearerToken(req);
  if (!token) {
    throw new ApiError(401, 'Authentication required', ERROR_CODES.UNAUTHORIZED);
  }

  let decoded;
  try {
    decoded = jwt.verify(token, env.jwtAccessSecret, { algorithms: ['HS256'] });
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      throw new ApiError(401, 'Authentication token has expired', ERROR_CODES.TOKEN_EXPIRED);
    }
    throw new ApiError(401, 'Invalid authentication token', ERROR_CODES.UNAUTHORIZED);
  }

  const user = await User.findById(decoded.sub);
  if (!user) {
    throw new ApiError(401, 'User account not found', ERROR_CODES.UNAUTHORIZED);
  }

  if (user.tokenVersion !== decoded.tokenVersion) {
    throw new ApiError(401, 'Session has been invalidated. Please log in again.', ERROR_CODES.UNAUTHORIZED);
  }

  if (user.status === USER_STATUS.SUSPENDED) {
    throw new ApiError(403, 'Your account has been suspended', ERROR_CODES.FORBIDDEN);
  }

  req.user = user;
  next();
});

export const optionalAuthenticate = asyncHandler(async (req, _res, next) => {
  const token = extractBearerToken(req);
  if (!token) {
    return next();
  }
  try {
    const decoded = jwt.verify(token, env.jwtAccessSecret, { algorithms: ['HS256'] });
    const user = await User.findById(decoded.sub);
    if (user && user.tokenVersion === decoded.tokenVersion && user.status !== USER_STATUS.SUSPENDED) {
      req.user = user;
    }
  } catch {
    // Ignore invalid optional tokens on public endpoints
  }
  next();
});

export const requireTrustedCookieRequest = asyncHandler(async (req, _res, next) => {
  const originHeader = req.headers.origin ? String(req.headers.origin).trim().replace(/\/+$/, '') : '';
  const refererHeader = req.headers.referer ? String(req.headers.referer).trim() : '';
  const fetchSite = req.headers['sec-fetch-site']
    ? String(req.headers['sec-fetch-site']).toLowerCase()
    : '';
  const hasCustomHeader = Boolean(req.headers['x-requested-with']);
  const isJsonContent = String(req.headers['content-type'] || '')
    .toLowerCase()
    .includes('application/json');

  if (originHeader && !env.corsOrigins.includes(originHeader)) {
    throw new ApiError(403, 'Untrusted origin for credentialed request', ERROR_CODES.FORBIDDEN);
  }

  if (!originHeader && refererHeader) {
    let refererOrigin = '';
    try {
      refererOrigin = new URL(refererHeader).origin.replace(/\/+$/, '');
    } catch {
      throw new ApiError(403, 'Invalid referer header', ERROR_CODES.FORBIDDEN);
    }
    const hostHeader = req.get('host');
    const sameHostReferer = hostHeader && refererOrigin === `${req.protocol}://${hostHeader}`;
    if (!env.corsOrigins.includes(refererOrigin) && !sameHostReferer) {
      throw new ApiError(403, 'Untrusted referer for credentialed request', ERROR_CODES.FORBIDDEN);
    }
  }

  if (fetchSite === 'cross-site' && (!originHeader || (!hasCustomHeader && !isJsonContent))) {
    throw new ApiError(
      403,
      'Cross-site credentialed request blocked by CSRF protection',
      ERROR_CODES.FORBIDDEN
    );
  }

  next();
});
