import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { User, UserRole } from '@/types';
import { authApi } from '@/lib/api';

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isFirstTime: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string, role: UserRole) => Promise<void>;
  logout: () => void;
  completeWalkthrough: () => void;
  setUser: React.Dispatch<React.SetStateAction<User | null>>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// helper to persist token & user
function setSession(token: string, user: User) {
  localStorage.setItem('token', token);
  // optionally set expiry or something
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isFirstTime, setIsFirstTime] = useState(true);

  // when component mounts try to restore session
  useEffect(() => {
    const token = localStorage.getItem('token');
    if (token) {
      // fetch current user from backend
      authApi.me()
        .then(u => setUser(u))
        .catch(() => {
          localStorage.removeItem('token');
        });
    }
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const data = await authApi.login(email, password);
    setSession(data.token, data.user);
    setUser(data.user);
    setIsFirstTime(true);
  }, []);

  const register = useCallback(async (name: string, email: string, password: string, role: UserRole) => {
    const data = await authApi.register(name, email, password, role);
    setSession(data.token, data.user);
    setUser(data.user);
    setIsFirstTime(true);
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem('token');
    setUser(null);
    setIsFirstTime(true);
  }, []);

  const completeWalkthrough = useCallback(() => {
    setIsFirstTime(false);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: !!user,
        isFirstTime,
        login,
        register,
        logout,
        completeWalkthrough,
        setUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
