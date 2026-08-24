import React, { createContext, useContext, useState, useEffect } from 'react';
import { UserDto, AuthResponseData, UserRole } from '@ticket-booking/shared';
import { apiClient, getStoredTokens, setStoredTokens } from '../services/api-client';

interface AuthContextType {
  user: UserDto | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<{ success: boolean; error?: string }>;
  register: (
    name: string,
    email: string,
    password: string,
    organizationName?: string,
    description?: string
  ) => Promise<{ success: boolean; error?: string }>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  hasRole: (roles: UserRole[]) => boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserDto | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  const refreshUser = async () => {
    const tokens = getStoredTokens();
    if (!tokens) {
      setUser(null);
      setLoading(false);
      return;
    }

    const response = await apiClient<UserDto>('/api/auth/me');
    if (response.success) {
      setUser(response.data);
    } else {
      setUser(null);
      setStoredTokens(null);
    }
    setLoading(false);
  };

  useEffect(() => {
    refreshUser();

    const handleUnauthorized = () => {
      setUser(null);
    };

    window.addEventListener('auth:unauthorized', handleUnauthorized);
    return () => {
      window.removeEventListener('auth:unauthorized', handleUnauthorized);
    };
  }, []);

  const login = async (email: string, password: string) => {
    const response = await apiClient<AuthResponseData>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password })
    });

    if (response.success) {
      setStoredTokens(response.data.tokens);
      setUser(response.data.user);
      return { success: true };
    }

    return { success: false, error: response.error.message };
  };

  const register = async (
    name: string,
    email: string,
    password: string,
    organizationName?: string,
    description?: string
  ) => {
    const response = await apiClient<AuthResponseData>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({ name, email, password, organizationName, description })
    });

    if (response.success) {
      setStoredTokens(response.data.tokens);
      setUser(response.data.user);
      return { success: true };
    }

    return { success: false, error: response.error.message };
  };

  const logout = async () => {
    const tokens = getStoredTokens();
    if (tokens?.refreshToken) {
      await apiClient('/api/auth/logout', {
        method: 'POST',
        body: JSON.stringify({ refreshToken: tokens.refreshToken })
      });
    }
    setStoredTokens(null);
    setUser(null);
  };

  const hasRole = (roles: UserRole[]): boolean => {
    if (!user) return false;
    return roles.includes(user.role);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        register,
        logout,
        refreshUser,
        hasRole
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextType {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
