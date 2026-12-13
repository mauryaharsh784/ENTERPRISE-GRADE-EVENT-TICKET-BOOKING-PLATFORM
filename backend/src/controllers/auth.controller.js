import * as authService from '../services/auth.service.js';
import { sendSuccess } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const register = asyncHandler(async (req, res) => {
  const { user, accessToken, refreshToken } = await authService.registerCustomer(req.body);
  res.cookie(authService.REFRESH_COOKIE_NAME, refreshToken, authService.getRefreshCookieOptions());

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Account created successfully',
    data: { user, accessToken }
  });
});

export const login = asyncHandler(async (req, res) => {
  const { user, accessToken, refreshToken } = await authService.loginUser(req.body);
  res.cookie(authService.REFRESH_COOKIE_NAME, refreshToken, authService.getRefreshCookieOptions());

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Logged in successfully',
    data: { user, accessToken }
  });
});

export const refresh = asyncHandler(async (req, res) => {
  const rawToken = req.cookies?.[authService.REFRESH_COOKIE_NAME];
  try {
    const { user, accessToken, refreshToken } = await authService.rotateRefreshToken(rawToken);
    res.cookie(authService.REFRESH_COOKIE_NAME, refreshToken, authService.getRefreshCookieOptions());

    return sendSuccess(res, {
      statusCode: 200,
      message: 'Session refreshed',
      data: { user, accessToken }
    });
  } catch (err) {
    res.clearCookie(authService.REFRESH_COOKIE_NAME, authService.getClearRefreshCookieOptions());
    throw err;
  }
});

export const logout = asyncHandler(async (req, res) => {
  const rawToken = req.cookies?.[authService.REFRESH_COOKIE_NAME];
  await authService.logoutUser(req.user?._id, rawToken);
  res.clearCookie(authService.REFRESH_COOKIE_NAME, authService.getClearRefreshCookieOptions());

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Logged out successfully'
  });
});

export const verifyEmail = asyncHandler(async (req, res) => {
  const user = await authService.verifyEmailToken(req.params.token);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Email verified successfully',
    data: { user }
  });
});

export const resendVerification = asyncHandler(async (req, res) => {
  const result = await authService.resendVerificationEmail(req.user._id);
  return sendSuccess(res, {
    statusCode: 200,
    message: result.alreadyVerified ? 'Email is already verified' : 'Verification email sent',
    data: result
  });
});

export const forgotPassword = asyncHandler(async (req, res) => {
  await authService.requestPasswordReset(req.body.email, {
    requestOrigin: req.get('origin') || ''
  });
  return sendSuccess(res, {
    statusCode: 200,
    message: 'If an account exists for this email, password reset instructions have been sent.'
  });
});

export const resetPassword = asyncHandler(async (req, res) => {
  await authService.resetPasswordWithToken(req.params.token, req.body.password);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Password reset successfully. You may now log in.'
  });
});

export const changePassword = asyncHandler(async (req, res) => {
  await authService.changeUserPassword(
    req.user._id,
    req.body.currentPassword,
    req.body.newPassword
  );
  res.clearCookie(authService.REFRESH_COOKIE_NAME, authService.getClearRefreshCookieOptions());
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Password updated successfully'
  });
});

export const getMe = asyncHandler(async (req, res) => {
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Authenticated user profile',
    data: { user: req.user.toJSON() }
  });
});
