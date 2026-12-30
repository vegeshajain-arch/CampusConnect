import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { TOKEN_STORAGE_KEY, UNAUTHORIZED_EVENT, getErrorMessage } from '../services/api';
import authService from '../services/authService';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_STORAGE_KEY));
  const [loading, setLoading] = useState(Boolean(localStorage.getItem(TOKEN_STORAGE_KEY)));

  const persistSession = useCallback((nextToken, nextUser) => {
    if (nextToken) {
      localStorage.setItem(TOKEN_STORAGE_KEY, nextToken);
      setToken(nextToken);
    }
    setUser(nextUser || null);
  }, []);

  const clearSession = useCallback(() => {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    setToken(null);
    setUser(null);
  }, []);

  const refreshUser = useCallback(async () => {
    const storedToken = localStorage.getItem(TOKEN_STORAGE_KEY);
    if (!storedToken) {
      clearSession();
      setLoading(false);
      return null;
    }

    try {
      const response = await authService.getMe();
      setUser(response.user);
      setToken(storedToken);
      return response.user;
    } catch (error) {
      const status = error?.response?.status;
      if (status === 401 || status === 403) {
        clearSession();
      }
      return null;
    } finally {
      setLoading(false);
    }
  }, [clearSession]);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  // Gracefully clear expired or revoked sessions triggered by any 401 API response
  useEffect(() => {
    const handleUnauthorized = () => {
      clearSession();
    };
    window.addEventListener(UNAUTHORIZED_EVENT, handleUnauthorized);
    return () => window.removeEventListener(UNAUTHORIZED_EVENT, handleUnauthorized);
  }, [clearSession]);

  const register = useCallback(
    async (payload) => {
      try {
        const response = await authService.register(payload);
        persistSession(response.token, response.user);
        return { ok: true, user: response.user };
      } catch (error) {
        return {
          ok: false,
          message: getErrorMessage(error, 'Unable to create your account right now.'),
        };
      }
    },
    [persistSession]
  );

  const login = useCallback(
    async (credentials) => {
      try {
        const response = await authService.login(credentials);
        persistSession(response.token, response.user);
        return { ok: true, user: response.user };
      } catch (error) {
        return {
          ok: false,
          message: getErrorMessage(error, 'Invalid email or password.'),
        };
      }
    },
    [persistSession]
  );

  const logout = useCallback(async () => {
    try {
      await authService.logout();
    } catch {
      // Stateless JWT logout still clears local credentials cleanly
    } finally {
      clearSession();
    }
  }, [clearSession]);

  const updateProfile = useCallback(async (payload) => {
    try {
      const response = await authService.updateProfile(payload);
      setUser(response.user);
      return { ok: true, user: response.user, message: response.message };
    } catch (error) {
      return {
        ok: false,
        message: getErrorMessage(error, 'Unable to update your profile right now.'),
      };
    }
  }, []);

  const value = useMemo(
    () => ({
      user,
      token,
      loading,
      isAuthenticated: Boolean(user && token),
      isAdmin: user?.role === 'admin',
      isStudent: user?.role === 'student',
      isAuthImplemented: true,
      register,
      login,
      logout,
      refreshUser,
      updateProfile,
    }),
    [user, token, loading, register, login, logout, refreshUser, updateProfile]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used inside an AuthProvider');
  }
  return context;
}
