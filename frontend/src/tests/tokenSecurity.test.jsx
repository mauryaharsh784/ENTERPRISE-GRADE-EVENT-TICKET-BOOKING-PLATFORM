import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { vi } from 'vitest';
import { AppRoutes } from '../App';
import {
  apiClient,
  clearAccessToken,
  getAccessToken,
  refreshSession,
  setAccessToken
} from '../api/client';
import { AuthProvider } from '../context/AuthContext';

function createHttpError(status, data, config) {
  const error = new Error(data?.message || `HTTP ${status}`);
  error.response = { status, data, config };
  error.config = config;
  return error;
}

function renderTokenApp(route = '/') {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false }
    }
  });

  const view = render(
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <MemoryRouter initialEntries={[route]}>{<AppRoutes />}</MemoryRouter>
      </AuthProvider>
    </QueryClientProvider>
  );

  return { ...view, queryClient };
}

describe('Memory-Only Access Token, Single-Flight Refresh & Multi-Tab Security', () => {
  const originalAdapter = apiClient.defaults.adapter;
  const originalLocks = navigator.locks;

  beforeEach(() => {
    vi.restoreAllMocks();
    clearAccessToken();
    localStorage.clear();
    sessionStorage.clear();
  });

  afterEach(() => {
    apiClient.defaults.adapter = originalAdapter;
    Object.defineProperty(navigator, 'locks', {
      configurable: true,
      value: originalLocks
    });
    clearAccessToken();
    localStorage.clear();
    sessionStorage.clear();
  });

  it('stores access token strictly in memory on login (never localStorage or sessionStorage)', async () => {
    const user = userEvent.setup();
    const localSetSpy = vi.spyOn(Storage.prototype, 'setItem');

    apiClient.defaults.adapter = async (config) => {
      if (config.url?.includes('/auth/refresh')) {
        return Promise.reject(
          createHttpError(401, { success: false, message: 'Refresh token missing' }, config)
        );
      }
      if (config.url?.includes('/auth/login')) {
        expect(config.withCredentials).toBe(true);
        return {
          status: 200,
          data: {
            success: true,
            data: {
              accessToken: 'mem-only-access-jwt',
              user: { _id: 'u1', name: 'Aarav', email: 'aarav@test.com', role: 'CUSTOMER' }
            }
          },
          headers: {},
          config
        };
      }
      if (config.url?.includes('/bookings/me')) {
        return { status: 200, data: { success: true, data: [], meta: { total: 0 } }, headers: {}, config };
      }
      if (config.url?.includes('/tickets/me') || config.url?.includes('/wishlist')) {
        return { status: 200, data: { success: true, data: [] }, headers: {}, config };
      }
      if (config.url?.includes('/notifications')) {
        return { status: 200, data: { success: true, data: { notifications: [], unreadCount: 0 } }, headers: {}, config };
      }
      return { status: 200, data: { success: true, data: [] }, headers: {}, config };
    };

    renderTokenApp('/login');

    await user.type(await screen.findByLabelText(/email address/i, {}, { timeout: 5000 }), 'aarav@test.com');
    await user.type(screen.getByLabelText(/password/i), 'StrongPass!123');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    expect(await screen.findByText(/welcome back, aarav/i, {}, { timeout: 5000 })).toBeInTheDocument();
    expect(getAccessToken()).toBe('mem-only-access-jwt');
    expect(localStorage.getItem('eventify_access_token')).toBeNull();
    expect(sessionStorage.getItem('eventify_access_token')).toBeNull();
    expect(localSetSpy).not.toHaveBeenCalled();
  }, 15000);

  it('restores authenticated session cleanly on page reload via HttpOnly refresh cookie', async () => {
    let refreshCalls = 0;

    apiClient.defaults.adapter = async (config) => {
      if (config.url?.includes('/auth/refresh')) {
        refreshCalls += 1;
        expect(config.withCredentials).toBe(true);
        expect(config.headers['X-Requested-With']).toBe('XMLHttpRequest');
        return {
          status: 200,
          data: {
            success: true,
            data: {
              accessToken: 'restored-access-jwt',
              user: { _id: 'u1', name: 'Meera', email: 'meera@test.com', role: 'CUSTOMER' }
            }
          },
          headers: {},
          config
        };
      }
      if (config.url?.includes('/bookings/me')) {
        return { status: 200, data: { success: true, data: [], meta: { total: 0 } }, headers: {}, config };
      }
      if (config.url?.includes('/notifications')) {
        return { status: 200, data: { success: true, data: { notifications: [], unreadCount: 0 } }, headers: {}, config };
      }
      return { status: 200, data: { success: true, data: [] }, headers: {}, config };
    };

    expect(getAccessToken()).toBeNull();
    renderTokenApp('/dashboard');

    expect(await screen.findByText(/welcome back, meera/i, {}, { timeout: 5000 })).toBeInTheDocument();
    expect(refreshCalls).toBe(1);
    expect(getAccessToken()).toBe('restored-access-jwt');
    expect(localStorage.getItem('eventify_access_token')).toBeNull();
    expect(sessionStorage.getItem('eventify_access_token')).toBeNull();
  });

  it('deduplicates concurrent 401 refreshes into a single-flight call and completes booking & payment', async () => {
    let refreshCount = 0;
    let currentValidToken = 'fresh-jwt-after-expiry';
    setAccessToken('expired-jwt-initial');

    apiClient.defaults.adapter = async (config) => {
      if (config.url?.includes('/auth/refresh')) {
        refreshCount += 1;
        await new Promise((r) => setTimeout(r, 15));
        return {
          status: 200,
          data: {
            success: true,
            data: {
              accessToken: currentValidToken,
              user: { _id: 'u1', name: 'Rohan', role: 'CUSTOMER' }
            }
          },
          headers: {},
          config
        };
      }

      if (config.headers.Authorization !== `Bearer ${currentValidToken}`) {
        return Promise.reject(
          createHttpError(401, { success: false, code: 'TOKEN_EXPIRED', message: 'Expired' }, config)
        );
      }

      return {
        status: 200,
        data: { success: true, data: { url: config.url } },
        headers: {},
        config
      };
    };

    const [bRes, tRes, nRes] = await Promise.all([
      apiClient.get('/bookings/me'),
      apiClient.get('/tickets/me'),
      apiClient.get('/notifications')
    ]);

    expect(refreshCount).toBe(1);
    expect(bRes.data.data.url).toBe('/bookings/me');
    expect(tRes.data.data.url).toBe('/tickets/me');
    expect(nRes.data.data.url).toBe('/notifications');
    expect(getAccessToken()).toBe('fresh-jwt-after-expiry');

    // Also verify booking & Razorpay create-order succeed transparently after expiry + single refresh
    currentValidToken = 'fresh-jwt-checkout';
    setAccessToken('expired-checkout-jwt');

    const bookRes = await apiClient.post('/events/ev1/book', { quantity: 2 });
    const orderRes = await apiClient.post('/payments/create-order', { bookingId: 'bk1' });

    expect(refreshCount).toBe(2);
    expect(bookRes.data.data.url).toBe('/events/ev1/book');
    expect(orderRes.data.data.url).toBe('/payments/create-order');
  });

  it('prevents infinite refresh loops, clears state on failed refresh/suspension, and coordinates tabs', async () => {
    let refreshAttempts = 0;
    const lockSpy = vi.fn(async (_name, fn) => fn());
    Object.defineProperty(navigator, 'locks', {
      configurable: true,
      value: { request: lockSpy }
    });

    setAccessToken('stale-jwt');
    apiClient.defaults.adapter = async (config) => {
      if (config.url?.includes('/auth/refresh')) {
        refreshAttempts += 1;
        return Promise.reject(
          createHttpError(401, { success: false, message: 'Refresh revoked' }, config)
        );
      }
      if (config.url?.includes('/auth/me')) {
        return Promise.reject(createHttpError(401, { success: false, message: 'Token expired' }, config));
      }
      return { status: 200, data: { success: true, data: [] }, headers: {}, config };
    };

    await expect(refreshSession()).rejects.toThrow();
    expect(refreshAttempts).toBe(1);
    expect(lockSpy).toHaveBeenCalledWith('eventify_token_refresh', expect.any(Function));
    expect(getAccessToken()).toBeNull();

    // Multi-tab BroadcastChannel logout synchronizes active dashboard tab -> redirects to /login
    setAccessToken('active-tab-jwt');
    apiClient.defaults.adapter = async (config) => {
      if (config.url?.includes('/auth/me')) {
        return {
          status: 200,
          data: {
            success: true,
            data: { user: { _id: 'u1', name: 'Tab User', email: 'tab@test.com', role: 'CUSTOMER' } }
          },
          headers: {},
          config
        };
      }
      if (config.url?.includes('/bookings/me')) {
        return { status: 200, data: { success: true, data: [], meta: { total: 0 } }, headers: {}, config };
      }
      if (config.url?.includes('/notifications')) {
        return { status: 200, data: { success: true, data: { notifications: [], unreadCount: 0 } }, headers: {}, config };
      }
      return { status: 200, data: { success: true, data: [] }, headers: {}, config };
    };

    renderTokenApp('/dashboard');
    expect(await screen.findByText(/welcome back, tab user/i, {}, { timeout: 5000 })).toBeInTheDocument();

    const otherTabChannel = new window.BroadcastChannel('eventify_auth');
    await act(async () => {
      otherTabChannel.postMessage({ type: 'LOGOUT', timestamp: Date.now() });
    });
    otherTabChannel.close();

    expect(await screen.findByText(/welcome back/i, {}, { timeout: 5000 })).toBeInTheDocument();
    expect(await screen.findByRole('button', { name: /sign in/i })).toBeInTheDocument();
    expect(getAccessToken()).toBeNull();

    // Suspended user 403 clears active in-memory token cleanly
    setAccessToken('suspended-user-jwt');
    apiClient.defaults.adapter = async (config) =>
      Promise.reject(
        createHttpError(403, { success: false, code: 'FORBIDDEN', message: 'Your account has been suspended' }, config)
      );
    await expect(apiClient.get('/bookings/me')).rejects.toThrow(/suspended/i);
    expect(getAccessToken()).toBeNull();
  });

  it('enforces Customer, Organizer, and Admin route protection with memory tokens and password change invalidation', async () => {
    const user = userEvent.setup();
    setAccessToken('org-jwt');

    apiClient.defaults.adapter = async (config) => {
      if (config.url?.includes('/auth/me')) {
        return {
          status: 200,
          data: {
            success: true,
            data: {
              user: { _id: 'org1', name: 'Aria', email: 'aria@test.com', role: 'ORGANIZER', isEmailVerified: true }
            }
          },
          headers: {},
          config
        };
      }
      if (config.url?.includes('/auth/change-password')) {
        return { status: 200, data: { success: true, message: 'Password updated' }, headers: {}, config };
      }
      if (config.url?.includes('/auth/refresh')) {
        return Promise.reject(createHttpError(401, { success: false, message: 'Logged out' }, config));
      }
      if (config.url?.includes('/bookings/me')) {
        return { status: 200, data: { success: true, data: [], meta: { total: 0 } }, headers: {}, config };
      }
      if (config.url?.includes('/notifications')) {
        return { status: 200, data: { success: true, data: { notifications: [], unreadCount: 0 } }, headers: {}, config };
      }
      return { status: 200, data: { success: true, data: [] }, headers: {}, config };
    };

    // Organizer attempting /admin is redirected to /dashboard
    const { unmount } = renderTokenApp('/admin');
    expect(await screen.findByText(/welcome back, aria/i, {}, { timeout: 5000 })).toBeInTheDocument();
    unmount();

    // Customer updating password triggers session invalidation & redirect to /login
    setAccessToken('cust-jwt');
    renderTokenApp('/dashboard/settings');
    await user.type(await screen.findByPlaceholderText(/current password/i, {}, { timeout: 5000 }), 'OldPass!123');
    await user.type(screen.getByPlaceholderText(/new strong password/i), 'NewStrongPass!456');
    await user.click(screen.getByRole('button', { name: /update password/i }));

    expect(await screen.findByRole('button', { name: /sign in/i }, { timeout: 5000 })).toBeInTheDocument();
    expect(getAccessToken()).toBeNull();
  });
});
