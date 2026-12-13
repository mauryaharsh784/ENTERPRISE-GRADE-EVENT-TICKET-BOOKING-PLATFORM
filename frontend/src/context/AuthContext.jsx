import { useQueryClient } from '@tanstack/react-query';
import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  broadcastAuthEvent,
  clearAccessToken,
  getAccessToken,
  setAccessToken,
  subscribeAuthChannel,
  subscribeAuthInvalidation
} from '../api/client';
import { authApi } from '../api/services';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const queryClient = useQueryClient();

  const clearLocalSession = useCallback(
    ({ broadcast = false } = {}) => {
      clearAccessToken();
      setUser(null);
      queryClient.clear();
      if (broadcast) {
        broadcastAuthEvent('LOGOUT');
      }
    },
    [queryClient]
  );

  const loadSession = useCallback(async ({ forceRefresh = false } = {}) => {
    try {
      if (!forceRefresh && getAccessToken()) {
        const res = await authApi.me();
        setUser(res.data?.user || null);
      } else {
        const res = await authApi.refresh();
        if (res?.data?.accessToken) {
          setAccessToken(res.data.accessToken);
        }
        setUser(res?.data?.user || null);
      }
    } catch {
      clearAccessToken();
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSession();
  }, [loadSession]);

  useEffect(() => {
    const unsubscribeInvalidation = subscribeAuthInvalidation(() => {
      clearLocalSession();
    });
    const unsubscribeChannel = subscribeAuthChannel((event) => {
      if (event.type === 'LOGOUT' || event.type === 'SESSION_REVOKED') {
        clearLocalSession();
      } else if (event.type === 'LOGIN') {
        loadSession({ forceRefresh: true });
      }
    });

    return () => {
      unsubscribeInvalidation();
      unsubscribeChannel();
    };
  }, [clearLocalSession, loadSession]);

  const login = useCallback(
    async (credentials) => {
      const res = await authApi.login(credentials);
      setAccessToken(res.data.accessToken);
      setUser(res.data.user);
      queryClient.clear();
      broadcastAuthEvent('LOGIN');
      return res.data.user;
    },
    [queryClient]
  );

  const register = useCallback(
    async (payload) => {
      const res = await authApi.register(payload);
      setAccessToken(res.data.accessToken);
      setUser(res.data.user);
      queryClient.clear();
      broadcastAuthEvent('LOGIN');
      return res.data.user;
    },
    [queryClient]
  );

  const logout = useCallback(async () => {
    try {
      await authApi.logout();
    } catch {
      // Clear local session state even if network request fails
    }
    clearLocalSession({ broadcast: true });
  }, [clearLocalSession]);

  const invalidateSession = useCallback(() => {
    clearLocalSession({ broadcast: true });
  }, [clearLocalSession]);

  const refreshUser = useCallback(async () => {
    try {
      const res = await authApi.me();
      setUser(res.data?.user || null);
    } catch {
      // ignore
    }
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated: Boolean(user),
        login,
        register,
        logout,
        invalidateSession,
        refreshUser
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
