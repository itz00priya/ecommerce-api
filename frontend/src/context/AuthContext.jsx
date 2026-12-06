import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { fetchCurrentUser, loginUser, registerUser } from '../api/auth';
import {
  clearTokens,
  getAccessToken,
  getRefreshToken,
  registerAuthFailureHandler,
  setTokens,
} from '../api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(() => Boolean(getAccessToken() || getRefreshToken()));

  const logout = useCallback(() => {
    clearTokens();
    setUser(null);
  }, []);

  useEffect(() => {
    registerAuthFailureHandler(() => {
      setUser(null);
    });
  }, []);

  useEffect(() => {
    let active = true;

    async function loadUser() {
      if (!getAccessToken() && !getRefreshToken()) {
        if (active) setLoading(false);
        return;
      }

      try {
        const me = await fetchCurrentUser();
        if (active) {
          setUser(me);
        }
      } catch {
        clearTokens();
        if (active) {
          setUser(null);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadUser();
    return () => {
      active = false;
    };
  }, []);

  const login = useCallback(async ({ email, password }) => {
    const tokens = await loginUser({ email, password });
    setTokens(tokens.access, tokens.refresh);
    const me = await fetchCurrentUser();
    setUser(me);
    return me;
  }, []);

  const register = useCallback(async ({ email, username, phone, password }) => {
    const data = await registerUser({ email, username, phone, password });
    return data;
  }, []);

  const value = {
    user,
    isAuthenticated: Boolean(user),
    loading,
    login,
    register,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}

