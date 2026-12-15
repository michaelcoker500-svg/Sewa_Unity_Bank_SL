import React, { useCallback, useEffect, useState } from 'react';
import { api } from '../services/api';
import { AuthContext } from './authStore';
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState(null);
  const restore = useCallback(async () => {
    try { setUser(await api.me()); setAuthError(null); }
    catch (error) { setUser(null); if (error.status !== 401) setAuthError(error.message); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => {
    let active = true;
    api.me().then(value => { if (active) setUser(value); }).catch(error => {
      if (active && error.status !== 401) setAuthError(error.message);
    }).finally(() => { if (active) setLoading(false); });
    const expired = () => { setUser(null); setAuthError('Your session expired. Please sign in again.'); };
    window.addEventListener('bankwise:session-expired', expired);
    return () => { active = false; window.removeEventListener('bankwise:session-expired', expired); };
  }, []);
  const authenticate = async operation => {
    setAuthError(null);
    try { const value = await operation(); setUser(value); return { success: true, user: value, session: true }; }
    catch (error) { setAuthError(error.message); return { success: false, error: error.message }; }
  };
  const login = (email, password) => authenticate(() => api.login(email, password));
  const logout = async () => { await api.logout(); setUser(null); setAuthError(null); };
  return <AuthContext.Provider value={{ user, role: user?.role || null, loading, authError, login, logout, reloadUser: restore }}>{children}</AuthContext.Provider>;
}
