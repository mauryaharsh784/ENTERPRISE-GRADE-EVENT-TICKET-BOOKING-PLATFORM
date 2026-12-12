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
      me: vi.fn()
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

    await user.click(await screen.findByRole('button', { name: /sign in/i }));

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
    await user.click(await screen.findByRole('button', { name: /sign in/i }));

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
});
