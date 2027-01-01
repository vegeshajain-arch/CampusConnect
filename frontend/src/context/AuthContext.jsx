import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  TOKEN_STORAGE_KEY,
  UNAUTHORIZED_EVENT,
  clearStoredToken,
  getErrorMessage,
  getStoredToken,
  setStoredToken,
} from '../services/api';
import authService from '../services/authService';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => getStoredToken());
  const [loading, setLoading] = useState(Boolean(getStoredToken()));

  // Monotonic sequence ID prevents stale in-flight /auth/me responses
  // from overwriting a newer login, logout, or account switch.
  const sessionSeqRef = useRef(0);
  const tokenRef = useRef(token);

  useEffect(() => {
    tokenRef.current = token;
  }, [token]);

  const clearSession = useCallback(() => {
    sessionSeqRef.current += 1;
    clearStoredToken();
    tokenRef.current = null;
    setToken(null);
    setUser(null);
    setLoading(false);
  }, []);

  const persistSession = useCallback((nextToken, nextUser) => {
    if (!nextToken || !nextUser) {
      clearSession();
      return false;
    }
    sessionSeqRef.current += 1;
    setStoredToken(nextToken);
    tokenRef.current = nextToken;
    setToken(nextToken);
    setUser(nextUser);
    setLoading(false);
    return true;
  }, [clearSession]);

  const refreshUser = useCallback(async () => {
    const requestSeq = ++sessionSeqRef.current;
    const storedToken = getStoredToken();

    if (!storedToken) {
      tokenRef.current = null;
      setToken(null);
      setUser(null);
      setLoading(false);
      return null;
    }

    try {
      const response = await authService.getMe();

      // Discard stale response if login/logout/storage event happened mid-flight
      if (requestSeq !== sessionSeqRef.current || getStoredToken() !== storedToken) {
        return null;
      }

      tokenRef.current = storedToken;
      setToken(storedToken);
      setUser(response.user);
      return response.user;
    } catch (error) {
      if (requestSeq !== sessionSeqRef.current) {
        return null;
      }
      const status = error?.response?.status;
      if (status === 401 || status === 403) {
        clearSession();
      }
      return null;
    } finally {
      if (requestSeq === sessionSeqRef.current) {
        setLoading(false);
      }
    }
  }, [clearSession]);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  // Synchronize auth state across browser tabs so switching accounts or logging
  // out in another tab can never leave this tab showing stale admin/student UI
  // while Axios sends the new tab's token from shared localStorage.
  useEffect(() => {
    const syncFromStorage = () => {
      const latestToken = getStoredToken();
      if (latestToken === tokenRef.current) {
        return;
      }

      if (!latestToken) {
        clearSession();
        return;
      }

      // Immediately enter loading state so ProtectedRoute blocks stale role actions
      // until the new token's identity and role are verified with /api/auth/me.
      tokenRef.current = latestToken;
      setToken(latestToken);
      setUser(null);
      setLoading(true);
      refreshUser();
    };

    const handleStorage = (event) => {
      if (event.key === null || event.key === TOKEN_STORAGE_KEY) {
        syncFromStorage();
      }
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        syncFromStorage();
      }
    };

    window.addEventListener('storage', handleStorage);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      window.removeEventListener('storage', handleStorage);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [clearSession, refreshUser]);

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
      // Clear any previous session before switching to a newly registered account
      clearSession();
      try {
        const response = await authService.register(payload);
        if (!persistSession(response.token, response.user)) {
          return { ok: false, message: 'Incomplete registration response from server.' };
        }
        return { ok: true, user: response.user };
      } catch (error) {
        return {
          ok: false,
          message: getErrorMessage(error, 'Unable to create your account right now.'),
        };
      }
    },
    [clearSession, persistSession]
  );

  const login = useCallback(
    async (credentials) => {
      // Clear any previous session token so switching accounts can never reuse it
      clearSession();
      try {
        const response = await authService.login(credentials);
        if (!persistSession(response.token, response.user)) {
          return { ok: false, message: 'Incomplete sign-in response from server.' };
        }
        return { ok: true, user: response.user };
      } catch (error) {
        return {
          ok: false,
          message: getErrorMessage(error, 'Invalid email or password.'),
        };
      }
    },
    [clearSession, persistSession]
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
    const expectedToken = tokenRef.current;
    try {
      const response = await authService.updateProfile(payload);
      // Only apply update if the session did not change mid-flight
      if (tokenRef.current === expectedToken) {
        setUser(response.user);
      }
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
      isAuthenticated: Boolean(user && token && getStoredToken() === token),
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
