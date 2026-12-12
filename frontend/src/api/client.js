import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api';

let accessTokenMemory = localStorage.getItem('eventify_access_token') || null;

export function setAccessToken(token) {
  accessTokenMemory = token;
  if (token) {
    localStorage.setItem('eventify_access_token', token);
  } else {
    localStorage.removeItem('eventify_access_token');
  }
}

export function getAccessToken() {
  if (!accessTokenMemory) {
    accessTokenMemory = localStorage.getItem('eventify_access_token') || null;
  }
  return accessTokenMemory;
}

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json'
  }
});

apiClient.interceptors.request.use((config) => {
  const token = getAccessToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

let refreshPromise = null;

apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    const isAuthRefresh = originalRequest?.url?.includes('/auth/refresh');
    const isAuthLogin = originalRequest?.url?.includes('/auth/login');

    if (
      error.response?.status === 401 &&
      !originalRequest?._retry &&
      !isAuthRefresh &&
      !isAuthLogin
    ) {
      originalRequest._retry = true;
      try {
        if (!refreshPromise) {
          refreshPromise = apiClient.post('/auth/refresh').finally(() => {
            refreshPromise = null;
          });
        }
        const refreshRes = await refreshPromise;
        const newToken = refreshRes.data?.data?.accessToken;
        if (newToken) {
          setAccessToken(newToken);
          originalRequest.headers.Authorization = `Bearer ${newToken}`;
          return apiClient(originalRequest);
        }
      } catch {
        setAccessToken(null);
      }
    }

    return Promise.reject(error);
  }
);
