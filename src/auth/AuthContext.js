import { createContext, useContext, useMemo, useState } from 'react';
import posApi from '../services/posApi';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);

  const value = useMemo(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      async login(username, password) {
        const authenticatedUser = await posApi.auth.login({ username, password });
        setUser(authenticatedUser);
        return authenticatedUser;
      },
      logout() {
        setUser(null);
      },
    }),
    [user]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside AuthProvider');
  return context;
}
