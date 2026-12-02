import { useCallback, useEffect, useMemo, useState } from 'react';
import { login as loginRequest } from '../api/authService';
import { clearStoredSession, httpClient, refreshAccessToken } from '../api/httpClient';
import { AuthContext } from './AuthContext';

function readStoredSession() {
  const accessToken = sessionStorage.getItem('accessToken');
  const expiresAt = Number(sessionStorage.getItem('expiresAt'));
  const storedUser = sessionStorage.getItem('usuarioSesion');

  if (!accessToken || !Number.isFinite(expiresAt) || !storedUser) {
    clearStoredSession();
    return null;
  }

  try {
    return { accessToken, expiresAt, user: JSON.parse(storedUser) };
  } catch {
    clearStoredSession();
    return null;
  }
}

export function AuthProvider({ children }) {
  const [session, setSession] = useState(readStoredSession);

  const logout = useCallback(async () => {
    try {
      await httpClient.post('/v1/auth/logout');
    } finally {
      clearStoredSession();
      setSession(null);
    }
  }, []);

  const signIn = useCallback(async (credentials) => {
    const newSession = await loginRequest(credentials);
    sessionStorage.setItem('accessToken', newSession.accessToken);
    sessionStorage.setItem('tokenType', newSession.tokenType);
    sessionStorage.setItem('expiresAt', String(newSession.expiresAt));
    sessionStorage.setItem('usuarioSesion', JSON.stringify(newSession.user));
    setSession(newSession);
    return newSession.user;
  }, []);

  useEffect(() => {
    function handleSessionExpired() {
      setSession(null);
    }

    function handleSessionRefreshed() {
      setSession(readStoredSession());
    }

    window.addEventListener('auth:session-expired', handleSessionExpired);
    window.addEventListener('auth:session-refreshed', handleSessionRefreshed);
    return () => {
      window.removeEventListener('auth:session-expired', handleSessionExpired);
      window.removeEventListener('auth:session-refreshed', handleSessionRefreshed);
    };
  }, []);

  useEffect(() => {
    if (!session) return undefined;

    let retryTimeout;
    let cancelled = false;
    const renew = async () => {
      try {
        await refreshAccessToken();
      } catch (error) {
        if (cancelled) return;
        if (error.response?.status === 401 || Date.now() >= session.expiresAt) {
          clearStoredSession();
          setSession(null);
          return;
        }

        retryTimeout = window.setTimeout(
          renew,
          Math.min(15000, Math.max(1000, session.expiresAt - Date.now()))
        );
      }
    };

    const refreshIn = Math.max(0, session.expiresAt - Date.now() - 60000);
    const timeout = window.setTimeout(renew, refreshIn);
    return () => {
      cancelled = true;
      window.clearTimeout(timeout);
      window.clearTimeout(retryTimeout);
    };
  }, [session]);

  const value = useMemo(() => ({ user: session?.user || null, signIn, logout }), [session, signIn, logout]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
