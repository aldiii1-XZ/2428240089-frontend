import { createContext, useContext, useState } from 'react';
import api from '../api/axios';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const tersimpan = localStorage.getItem('auth_user');
    return tersimpan ? JSON.parse(tersimpan) : null;
  });

  async function login(username, password) {
    const { data } = await api.post('/auth/login', { username, password });
    localStorage.setItem('token', data.token);

    // /auth/me membuktikan token benar-benar diterima server, sekaligus mengambil role.
    const me = await api.get('/auth/me');
    localStorage.setItem('auth_user', JSON.stringify(me.data));
    setUser(me.data);
    return me.data;
  }

  function logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('auth_user');
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{ user, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
