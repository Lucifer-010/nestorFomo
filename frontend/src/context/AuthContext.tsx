import React, { createContext, useContext, useState, useEffect } from 'react';
import { User } from '../types';
import { apiRequest, clearCsrfToken } from '../services/api';

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (identifier: string, password: string) => Promise<User>;
  signup: (payload: any) => Promise<any>;
  verifyOtp: (otpCode: string, email?: string) => Promise<User>;
  resendOtp: (email?: string) => Promise<{ ok: boolean; message: string }>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  updateBalance: (newBalance: number) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const checkAuth = async () => {
    try {
      const data = await apiRequest<{ authenticated: boolean; user: User | null }>('/api/auth/me/');
      if (data.authenticated && data.user) {
        setUser(data.user);
      } else {
        setUser(null);
      }
    } catch {
      setUser(null);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    checkAuth();
  }, []);

  const login = async (identifier: string, password: string): Promise<User> => {
    const data = await apiRequest<{ ok: boolean; user: User }>('/api/auth/login/', {
      method: 'POST',
      body: JSON.stringify({ identifier, password }),
    });
    setUser(data.user);
    return data.user;
  };

  const signup = async (payload: any) => {
    const res = await apiRequest('/api/auth/signup/', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    if (res?.user) {
      setUser(res.user);
    }
    return res;
  };

  const verifyOtp = async (otp_code: string, email?: string): Promise<User> => {
    const data = await apiRequest<{ ok: boolean; user: User }>('/api/auth/verify-otp/', {
      method: 'POST',
      body: JSON.stringify({ otp_code, email }),
    });
    setUser(data.user);
    return data.user;
  };

  const resendOtp = async (email?: string): Promise<{ ok: boolean; message: string }> => {
    return await apiRequest('/api/auth/resend-otp/', {
      method: 'POST',
      body: JSON.stringify({ email }),
    });
  };

  const logout = async (): Promise<void> => {
    try {
      await apiRequest('/api/auth/logout/', { method: 'POST' });
    } finally {
      clearCsrfToken();
      setUser(null);
    }
  };

  const refreshProfile = async (): Promise<void> => {
    try {
      const data = await apiRequest<{ ok: boolean; user: User; balance: number }>('/api/profile/');
      if (data.ok && data.user) {
        setUser(data.user);
      }
    } catch (e) {
      console.error('Failed to refresh profile', e);
    }
  };

  const updateBalance = (newBalance: number) => {
    setUser(prev => {
      if (!prev) return null;
      return {
        ...prev,
        profile: {
          ...prev.profile,
          balance: newBalance,
        },
      };
    });
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: !!user,
        isLoading,
        login,
        signup,
        verifyOtp,
        resendOtp,
        logout,
        refreshProfile,
        updateBalance,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
