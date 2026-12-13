import { Router } from 'express';
import * as authController from '../controllers/auth.controller.js';
import {
  authenticate,
  optionalAuthenticate,
  requireTrustedCookieRequest
} from '../middleware/auth.middleware.js';
import { authRateLimiter } from '../middleware/rateLimit.middleware.js';
import { validate } from '../middleware/validate.middleware.js';
import {
  changePasswordSchema,
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema
} from '../validators/auth.validator.js';

const router = Router();

router.post('/register', authRateLimiter, validate(registerSchema), authController.register);
router.post('/login', authRateLimiter, validate(loginSchema), authController.login);
router.post('/refresh', authRateLimiter, requireTrustedCookieRequest, authController.refresh);
router.post('/logout', requireTrustedCookieRequest, optionalAuthenticate, authController.logout);
router.get('/verify-email/:token', authRateLimiter, authController.verifyEmail);
router.post('/resend-verification', authRateLimiter, authenticate, authController.resendVerification);
router.post(
  '/forgot-password',
  authRateLimiter,
  validate(forgotPasswordSchema),
  authController.forgotPassword
);
router.post(
  '/reset-password/:token',
  authRateLimiter,
  validate(resetPasswordSchema),
  authController.resetPassword
);
router.patch(
  '/change-password',
  authenticate,
  validate(changePasswordSchema),
  authController.changePassword
);
router.get('/me', authenticate, authController.getMe);

export default router;
