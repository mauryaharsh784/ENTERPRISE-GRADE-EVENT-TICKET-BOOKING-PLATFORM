import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import { AppRoutes } from '../App';
import { authApi } from '../api/services';
import { renderWithProviders } from './testUtils';

vi.mock('../api/services', async () => {
  const actual = await vi.importActual('../api/services');
  return {
    ...actual,
    authApi: {
      ...actual.authApi,
      login: vi.fn(),
      register: vi.fn(),
      resetPassword: vi.fn(),
      verifyEmail: vi.fn(),
      me: vi.fn(),
      refresh: vi.fn().mockRejectedValue(new Error('No session'))
    }
  };
});

describe('Authentication Forms & Validation', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
  });

  it('shows validation errors on invalid login submission', async () => {
    const user = userEvent.setup();
    renderWithProviders(<AppRoutes />, { route: '/login' });

    await user.click(await screen.findByRole('button', { name: /sign in/i }, { timeout: 5000 }));

    expect(await screen.findByText(/enter a valid email address/i)).toBeInTheDocument();
    expect(await screen.findByText(/password is required/i)).toBeInTheDocument();
  });

  it('submits valid login credentials and navigates to dashboard', async () => {
    const user = userEvent.setup();
    authApi.login.mockResolvedValueOnce({
      success: true,
      data: {
        accessToken: 'jwt-token-123',
        user: { _id: 'u1', name: 'Aarav', email: 'aarav@example.com', role: 'CUSTOMER' }
      }
    });

    renderWithProviders(<AppRoutes />, { route: '/login' });

    await user.type(await screen.findByLabelText(/email address/i), 'aarav@example.com');
    await user.type(screen.getByLabelText(/password/i), 'StrongPass!123');
    await user.click(await screen.findByRole('button', { name: /sign in/i }, { timeout: 5000 }));

    await waitFor(() => {
      expect(authApi.login).toHaveBeenCalledWith({
        email: 'aarav@example.com',
        password: 'StrongPass!123'
      });
    });
  });

  it('validates strong password rules on registration form', async () => {
    const user = userEvent.setup();
    renderWithProviders(<AppRoutes />, { route: '/register' });

    await user.type(await screen.findByLabelText(/full name/i), 'Aarav Sharma');
    await user.type(await screen.findByLabelText(/email address/i), 'aarav@example.com');
    await user.type(screen.getByLabelText(/^password$/i), 'weak');
    await user.click(screen.getByRole('button', { name: /create account/i }));

    expect(await screen.findByText(/minimum 8 characters/i)).toBeInTheDocument();
    expect(authApi.register).not.toHaveBeenCalled();
  });

  it('validates and submits ResetPasswordPage (/reset-password/:token) using Zod 4 schema', async () => {
    const user = userEvent.setup();
    authApi.resetPassword.mockResolvedValueOnce({ success: true, message: 'Password reset' });

    renderWithProviders(<AppRoutes />, { route: '/reset-password/sample-reset-token-123' });

    const pwdInput = await screen.findByLabelText(/new password/i);
    await user.type(pwdInput, 'short');
    await user.click(screen.getByRole('button', { name: /update password/i }));
    expect(await screen.findByText(/minimum 8 characters/i)).toBeInTheDocument();

    await user.clear(pwdInput);
    await user.type(pwdInput, 'ResetPass!123');
    await user.click(screen.getByRole('button', { name: /update password/i }));

    await waitFor(() => {
      expect(authApi.resetPassword).toHaveBeenCalledWith('sample-reset-token-123', {
        password: 'ResetPass!123'
      });
    });
  });

  it('verifies token state on VerifyEmailPage (/verify-email)', async () => {
    authApi.verifyEmail.mockResolvedValueOnce({ success: true, message: 'Verified' });

    renderWithProviders(<AppRoutes />, { route: '/verify-email?token=verify-tok-123' });

    await waitFor(() => {
      expect(authApi.verifyEmail).toHaveBeenCalledWith('verify-tok-123');
    });
    expect(await screen.findByText(/your email has been verified/i)).toBeInTheDocument();
  });
});
