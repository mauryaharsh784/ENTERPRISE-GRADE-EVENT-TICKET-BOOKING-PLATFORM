import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api';

// Store short-lived access tokens strictly in memory (never localStorage or sessionStorage)
let accessTokenMemory = null;
let refreshPromise = null;

const TAB_ID =
  typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : `tab_${Math.random().toString(36).slice(2)}`;

const authInvalidationListeners = new Set();

function createAuthChannel() {
  if (typeof window !== 'undefined' && typeof window.BroadcastChannel === 'function') {
    return new window.BroadcastChannel('eventify_auth');
  }
  return null;
}

const SKIP_REFRESH_PATHS = [
  '/auth/login',
  '/auth/register',
  '/auth/refresh',
  '/auth/logout',
  '/auth/forgot-password',
  '/auth/reset-password',
  '/auth/verify-email'
];

export function setAccessToken(token) {
  accessTokenMemory = token || null;
}

export function getAccessToken() {
  return accessTokenMemory;
}

export function clearAccessToken() {
  accessTokenMemory = null;
}

export function subscribeAuthInvalidation(listener) {
  authInvalidationListeners.add(listener);
  return () => authInvalidationListeners.delete(listener);
}

function emitAuthInvalidation(reason) {
  authInvalidationListeners.forEach((listener) => {
    try {
      listener(reason);
    } catch {
      // Ignore subscriber errors during unmount
    }
  });
}

export function broadcastAuthEvent(type) {
  const channel = createAuthChannel();
  if (channel) {
    try {
      channel.postMessage({ type, senderId: TAB_ID, timestamp: Date.now() });
    } catch {
      // Ignore closed channel errors
    } finally {
      channel.close();
    }
  }
}

export function subscribeAuthChannel(listener) {
  const channel = createAuthChannel();
  if (!channel) return () => {};
  const handler = (event) => {
    if (event?.data?.type && event.data.senderId !== TAB_ID) {
      listener(event.data);
    }
  };
  channel.addEventListener('message', handler);
  return () => {
    channel.removeEventListener('message', handler);
    channel.close();
  };
}

function shouldSkipRefresh(url = '') {
  return SKIP_REFRESH_PATHS.some((path) => url.includes(path));
}

async function withCrossTabRefreshLock(task) {
  if (typeof navigator !== 'undefined' && typeof navigator.locks?.request === 'function') {
    return navigator.locks.request('eventify_token_refresh', task);
  }
  return task();
}

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
    'X-Requested-With': 'XMLHttpRequest'
  }
});

/**
 * Single-flight session refresh backed by the HttpOnly refresh cookie.
 * Deduplicates concurrent refreshes inside this tab and serializes refresh
 * token rotation across open tabs via Web Locks.
 */
export function refreshSession() {
  if (!refreshPromise) {
    refreshPromise = withCrossTabRefreshLock(async () => {
      try {
        const response = await apiClient.post('/auth/refresh', {}, { _skipAuthRefresh: true });
        const newToken = response.data?.data?.accessToken || null;
        if (!newToken) {
          throw new Error('Missing access token in refresh response');
        }
        setAccessToken(newToken);
        return response.data;
      } catch (err) {
        clearAccessToken();
        throw err;
      }
    }).finally(() => {
      refreshPromise = null;
    });
  }
  return refreshPromise;
}

apiClient.interceptors.request.use((config) => {
  const token = getAccessToken();
  if (token) {
    config.headers = config.headers || {};
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    if (
      error.response?.status === 401 &&
      originalRequest &&
      !originalRequest._retry &&
      !originalRequest._skipAuthRefresh &&
      !shouldSkipRefresh(originalRequest.url)
    ) {
      originalRequest._retry = true;

      const sentAuthHeader =
        originalRequest.headers?.Authorization || originalRequest.headers?.authorization;
      const latestToken = getAccessToken();
      if (latestToken && sentAuthHeader && sentAuthHeader !== `Bearer ${latestToken}`) {
        originalRequest.headers = originalRequest.headers || {};
        originalRequest.headers.Authorization = `Bearer ${latestToken}`;
        return apiClient(originalRequest);
      }

      const hadToken = Boolean(latestToken);
      try {
        const refreshData = await refreshSession();
        const newToken = refreshData?.data?.accessToken;
        if (newToken) {
          originalRequest.headers = originalRequest.headers || {};
          originalRequest.headers.Authorization = `Bearer ${newToken}`;
          return apiClient(originalRequest);
        }
      } catch (refreshError) {
        clearAccessToken();
        if (hadToken) {
          emitAuthInvalidation('SESSION_REVOKED');
          broadcastAuthEvent('SESSION_REVOKED');
        }
        return Promise.reject(refreshError);
      }
    }

    if (error.response?.status === 403 && error.response?.data?.code === 'FORBIDDEN' && getAccessToken()) {
      const msg = String(error.response?.data?.message || '').toLowerCase();
      if (msg.includes('suspended')) {
        clearAccessToken();
        emitAuthInvalidation('ACCOUNT_SUSPENDED');
        broadcastAuthEvent('SESSION_REVOKED');
      }
    }

    return Promise.reject(error);
  }
);
