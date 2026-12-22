import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { loginRequest } from '../api/authApi';
import { clearSession, makeSession, readSession, saveSession } from '../utils/session';

const AuthContext = createContext(null);
export function AuthProvider({ children }) {
  const [session, setSession] = useState(readSession);
  const logout = useCallback(() => { clearSession(); setSession(null); }, []);
  const login = async credentials => {
    const payload = await loginRequest(credentials);
    const next = makeSession(payload);
    saveSession(next);
    setSession(next);
    return next.user;
  };
  useEffect(() => {
    window.addEventListener('cybershield:session-expired', logout);
    return () => window.removeEventListener('cybershield:session-expired', logout);
  }, [logout]);
  useEffect(() => {
    if (!session) return;
    const check = () => { if (Date.now() >= session.expiresAt) logout(); };
    const timer = window.setInterval(check, 1000);
    window.addEventListener('focus', check);
    return () => { window.clearInterval(timer); window.removeEventListener('focus', check); };
  }, [session, logout]);
  return (
    <AuthContext.Provider value={{ user: session?.user ?? null, expiresAt: session?.expiresAt ?? null, isAuthenticated: Boolean(session), login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}
export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth requires AuthProvider.');
  return context;
}
