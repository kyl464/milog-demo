'use client';

import React, { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';
import { authApi, User } from '@/lib/api';

interface AuthContextType {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (data: RegisterData) => Promise<void>;
  logout: () => void;
  updateUser: (user: User) => void;
  refreshUser: () => Promise<void>;
}

export interface RegisterData {
  email: string;
  password: string;
  first_name: string;
  last_name: string;
  marketing_emails?: boolean;
  profile?: {
    age?: number;
    gender?: 'male' | 'female';
    weight?: number;
    height?: number;
    activity?: string;
  };
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const TOKEN_KEY = 'mealnote_token';
const USER_KEY = 'mealnote_user';

// SSR-safe localStorage helpers
const getStorageItem = (key: string): string | null => {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem(key);
};

const setStorageItem = (key: string, value: string): void => {
  if (typeof window === 'undefined') return;
  localStorage.setItem(key, value);
};

const removeStorageItem = (key: string): void => {
  if (typeof window === 'undefined') return;
  localStorage.removeItem(key);
};

const DUMMY_USER: User = {
  id: 1,
  email: "dummy@milog.com",
  first_name: "Dummy",
  last_name: "Account",
  marketing_emails: false,
  email_verified: true,
  xp: 1250,
  level: 5,
  coins: 500,
  current_streak: 7,
  longest_streak: 14,
  subscription_tier: 'premium',
  created_at: new Date().toISOString(),
  activity: 'moderate',
  age: 25,
  gender: 'male',
  height: 175,
  weight: 70,
  target_bmr: 1700,
  target_tdee: 2400,
};

const DUMMY_TOKEN = "dummy_token_v1";

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(() => {
    const saved = getStorageItem(USER_KEY);
    return saved ? JSON.parse(saved) : DUMMY_USER;
  });
  const [token, setToken] = useState<string | null>(() => {
    return getStorageItem(TOKEN_KEY) || DUMMY_TOKEN;
  });
  const [isLoading, setIsLoading] = useState(false);

  // Load saved auth state on mount
  useEffect(() => {
    if (token && token !== DUMMY_TOKEN) {
      authApi.getMe(token)
        .then((res) => {
          if (res.data?.user) {
            setUser(res.data.user);
            setStorageItem(USER_KEY, JSON.stringify(res.data.user));
          }
        })
        .catch(() => console.warn('AuthContext: Token verification failed'));
    }
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const res = await authApi.login({ email, password });
    
    if (res.data) {
      const { user, token } = res.data;
      setUser(user);
      setToken(token);
      setStorageItem(TOKEN_KEY, token);
      setStorageItem(USER_KEY, JSON.stringify(user));
    }
  }, []);

  const register = useCallback(async (data: RegisterData) => {
    const res = await authApi.register(data);
    
    if (res.data) {
      const { user, token } = res.data;
      setUser(user);
      setToken(token);
      setStorageItem(TOKEN_KEY, token);
      setStorageItem(USER_KEY, JSON.stringify(user));
    }
  }, []);

  const logout = useCallback(() => {
    setUser(null);
    setToken(null);
    removeStorageItem(TOKEN_KEY);
    removeStorageItem(USER_KEY);
  }, []);

  const updateUser = useCallback((updatedUser: User) => {
    setUser(updatedUser);
    setStorageItem(USER_KEY, JSON.stringify(updatedUser));
    // Also sync token state from localStorage (needed for Google login flow)
    const savedToken = getStorageItem(TOKEN_KEY);
    if (savedToken && !token) {
      setToken(savedToken);
    }
  }, [token]);

  const refreshUser = useCallback(async () => {
    if (!token) return;
    
    const res = await authApi.getMe(token);
    if (res.data?.user) {
      setUser(res.data.user);
      setStorageItem(USER_KEY, JSON.stringify(res.data.user));
    }
  }, [token]);

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isLoading,
        isAuthenticated: !!user && !!token && !isLoading,
        login,
        register,
        logout,
        updateUser,
        refreshUser,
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
