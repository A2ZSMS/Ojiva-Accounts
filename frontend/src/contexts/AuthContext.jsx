import React, { createContext, useContext, useState, useEffect } from 'react';
import api from '../api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser]       = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (token) {
      api.defaults.headers.common['Authorization'] = `Bearer ${token}`;
      api.get('/auth/me')
        .then(res => setUser(res.data))
        .catch(() => { localStorage.removeItem('token'); })
        .finally(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, []);

  const login = async (email, password) => {
    const res = await api.post('/auth/login', { email, password });
    localStorage.setItem('token', res.data.token);
    api.defaults.headers.common['Authorization'] = `Bearer ${res.data.token}`;
    setUser(res.data.user);
    return res.data.user;
  };

  const logout = () => {
    localStorage.removeItem('token');
    delete api.defaults.headers.common['Authorization'];
    setUser(null);
  };

  /* Legacy role check */
  const can = (...roles) => user && roles.includes(user.role);

  /**
   * Module permission check.
   * Admin always returns true.
   * Others: check CRUD booleans from DB permissions.
   *
   * @param {string} module  - e.g. 'financial'
   * @param {string} action  - 'view' | 'create' | 'edit' | 'delete' (default: 'view')
   */
  const canModule = (module, action = 'view') => {
    if (!user) return false;
    if (user.role === 'admin') return true;
    const perm = (user.permissions || {})[module];
    if (!perm) return false;
    const map = { view: 'can_view', create: 'can_create', edit: 'can_edit', delete: 'can_delete' };
    return !!perm[map[action] || 'can_view'];
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, can, canModule }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
