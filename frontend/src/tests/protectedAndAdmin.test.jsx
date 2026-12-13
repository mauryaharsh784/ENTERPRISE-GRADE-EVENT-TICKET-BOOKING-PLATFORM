import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import { AppRoutes } from '../App';
import { clearAccessToken, setAccessToken } from '../api/client';
import { authApi, categoriesApi } from '../api/services';
import { renderWithProviders } from './testUtils';

vi.mock('../api/services', async () => {
  const actual = await vi.importActual('../api/services');
  return {
    ...actual,
    authApi: { ...actual.authApi, me: vi.fn(), refresh: vi.fn() },
    categoriesApi: { ...actual.categoriesApi, list: vi.fn(), create: vi.fn() },
    bookingsApi: { ...actual.bookingsApi, mine: vi.fn().mockResolvedValue({ data: [], meta: { total: 0 } }) },
    ticketsApi: { ...actual.ticketsApi, mine: vi.fn().mockResolvedValue({ data: [] }) },
    wishlistApi: { ...actual.wishlistApi, list: vi.fn().mockResolvedValue({ data: [] }) },
    notificationsApi: { ...actual.notificationsApi, list: vi.fn().mockResolvedValue({ data: { unreadCount: 0 } }) }
  };
});

describe('Protected Routes & Admin Forms', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    clearAccessToken();
    localStorage.clear();
  });

  it('redirects unauthenticated users away from protected routes to login', async () => {
    authApi.refresh.mockRejectedValueOnce(new Error('No refresh session'));
    renderWithProviders(<AppRoutes />, { route: '/dashboard' });

    expect(await screen.findByText(/welcome back/i, {}, { timeout: 5000 })).toBeInTheDocument();
  });

  it('blocks customer users from admin routes', async () => {
    setAccessToken('cust-token');
    authApi.me.mockResolvedValue({
      data: { user: { _id: 'u1', name: 'Customer', email: 'c@test.com', role: 'CUSTOMER' } }
    });

    renderWithProviders(<AppRoutes />, { route: '/admin/categories' });

    expect(await screen.findByText(/welcome back, customer/i)).toBeInTheDocument();
  });

  it('allows admin to submit new category form', async () => {
    const user = userEvent.setup();
    setAccessToken('admin-token');
    authApi.me.mockResolvedValue({
      data: { user: { _id: 'a1', name: 'Admin', email: 'a@test.com', role: 'ADMIN' } }
    });
    categoriesApi.list.mockResolvedValue({ data: [] });
    categoriesApi.create.mockResolvedValue({ data: { _id: 'cat1', name: 'Comedy' } });

    renderWithProviders(<AppRoutes />, { route: '/admin/categories' });

    expect(await screen.findByText(/categories management/i)).toBeInTheDocument();

    await user.type(screen.getByPlaceholderText(/category name/i), 'Comedy');
    await user.type(screen.getByPlaceholderText(/short description/i), 'Stand-up nights');
    await user.click(screen.getByRole('button', { name: /add category/i }));

    await waitFor(() => {
      expect(categoriesApi.create).toHaveBeenCalledWith({
        name: 'Comedy',
        description: 'Stand-up nights',
        color: '#6D4AFF'
      });
    });
  });
});
