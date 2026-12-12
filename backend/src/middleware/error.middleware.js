import multer from 'multer';
import { ERROR_CODES } from '../constants/errorCodes.js';
import { env } from '../config/env.js';
import { logger, redactSensitiveUrl } from '../utils/logger.js';

const MULTER_ERROR_MESSAGES = {
  LIMIT_FILE_SIZE: 'Uploaded file exceeds maximum allowed size',
  LIMIT_FILE_COUNT: 'Too many uploaded files; only 1 banner is allowed',
  LIMIT_UNEXPECTED_FILE: 'Unexpected file upload field',
  LIMIT_FIELD_KEY: 'Upload form field name exceeds maximum length',
  LIMIT_FIELD_VALUE: 'Upload form field value exceeds maximum allowed size',
  LIMIT_FIELD_COUNT: 'Too many form fields in upload request',
  LIMIT_PART_COUNT: 'Too many parts in multipart upload request'
};

export function notFoundHandler(req, res) {
  return res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
    code: ERROR_CODES.NOT_FOUND,
    errors: []
  });
}

export function errorHandler(err, req, res, _next) {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal server error';
  let code = err.code || ERROR_CODES.INTERNAL_ERROR;
  let errors = err.errors || [];

  if (err.name === 'ZodError') {
    statusCode = 400;
    code = ERROR_CODES.VALIDATION_ERROR;
    message = 'Request validation failed';
    errors = err.issues.map((issue) => ({
      field: issue.path.join('.'),
      message: issue.message
    }));
  } else if (err.name === 'CastError') {
    statusCode = 400;
    code = ERROR_CODES.VALIDATION_ERROR;
    message = `Invalid identifier format for ${err.path}`;
  } else if (err.name === 'ValidationError') {
    statusCode = 400;
    code = ERROR_CODES.VALIDATION_ERROR;
    message = 'Database validation failed';
    errors = Object.values(err.errors || {}).map((e) => ({
      field: e.path,
      message: e.message
    }));
  } else if (err.code === 11000) {
    statusCode = 409;
    code = ERROR_CODES.CONFLICT;
    const duplicateKey = Object.keys(err.keyPattern || err.keyValue || {})[0] || 'field';
    if (duplicateKey === 'email') code = ERROR_CODES.DUPLICATE_EMAIL;
    if (duplicateKey === 'eventCode') code = ERROR_CODES.DUPLICATE_EVENT_CODE;
    message = `Duplicate value for ${duplicateKey}`;
  } else if (err.name === 'TokenExpiredError') {
    statusCode = 401;
    code = ERROR_CODES.TOKEN_EXPIRED;
    message = 'Authentication token has expired';
  } else if (err.name === 'JsonWebTokenError') {
    statusCode = 401;
    code = ERROR_CODES.UNAUTHORIZED;
    message = 'Invalid authentication token';
  } else if (err instanceof multer.MulterError || err.name === 'MulterError') {
    statusCode = 400;
    code = ERROR_CODES.VALIDATION_ERROR;
    message = MULTER_ERROR_MESSAGES[err.code] || 'Invalid file upload request';
  }

  if (statusCode >= 500) {
    logger.error(message, {
      path: redactSensitiveUrl(req.originalUrl),
      method: req.method,
      stack: env.isProduction ? undefined : err.stack
    });
  }

  return res.status(statusCode).json({
    success: false,
    message: statusCode >= 500 && env.isProduction ? 'Internal server error' : message,
    code,
    errors,
    ...(env.nodeEnv === 'development' && statusCode >= 500 ? { stack: err.stack } : {})
  });
}
