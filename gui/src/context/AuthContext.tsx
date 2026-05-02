import React, { createContext, useContext, useState, useEffect } from 'react';

interface AuthContextType {
  isAuthenticated: boolean;
  isConfigured: boolean;
  user: string | null;
  login: (username: string, password: string) => Promise<boolean>;
  setConfigured: (val: boolean) => void;
  checkConfig: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isConfigured, setIsConfigured] = useState(false);
  const [user, setUser] = useState<string | null>(null);

  const login = async (username: string, password: string) => {
    // Mock local auth as per plan
    if (username === 'admin' && password === 'admin') {
      setIsAuthenticated(true);
      setUser(username);
      return true;
    }
    return false;
  };

  const checkConfig = async () => {
    try {
      const resp = await fetch('http://127.0.0.1:8000/config');
      const data = await resp.json();
      setIsConfigured(data.has_key);
    } catch (e) {
      console.error("Failed to check config", e);
    }
  };

  useEffect(() => {
    if (isAuthenticated) {
      checkConfig();
    }
  }, [isAuthenticated]);

  return (
    <AuthContext.Provider value={{ isAuthenticated, isConfigured, user, login, setConfigured: setIsConfigured, checkConfig }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
};
