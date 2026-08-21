import React, { createContext, useContext, useState, useEffect } from 'react';
import { authAPI, workspacesAPI } from '../api/endpoints';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(localStorage.getItem('rm_token') || null);
  const [loading, setLoading] = useState(true);
  const [authState, setAuthState] = useState(
    localStorage.getItem('rm_token') ? 'authenticating' : 'unauthenticated'
  );
  const [workspaces, setWorkspaces] = useState([]);
  const [activeWorkspace, setActiveWorkspace] = useState(null);
  const [paperCount, setPaperCount] = useState(0);

  const logout = () => {
    try {
      localStorage.removeItem('rm_token');
      localStorage.removeItem('rm_user');
      localStorage.removeItem('adminEmail');
      localStorage.removeItem('adminUser');
      localStorage.removeItem('loggedInUser');
      localStorage.removeItem('userEmail');
      localStorage.removeItem('authToken');
      localStorage.removeItem('adminToken');
      localStorage.clear();
      sessionStorage.clear();
    } catch (err) {
      console.error('Storage clear error:', err);
    }
    setToken(null);
    setUser(null);
    setAuthState('unauthenticated');
    setWorkspaces([]);
    setActiveWorkspace(null);
    setPaperCount(0);
  };

  const loadWorkspaces = async () => {
    try {
      const res = await workspacesAPI.list();
      setWorkspaces(res.data);
      if (res.data.length > 0 && !activeWorkspace) {
        setActiveWorkspace(res.data[0]);
        setPaperCount(res.data[0].paper_count || 0);
      }
    } catch (err) {
      console.error('Failed to load workspaces:', err);
    }
  };

  useEffect(() => {
    const initAuth = async () => {
      const savedToken = localStorage.getItem('rm_token');
      if (savedToken) {
        try {
          const res = await authAPI.getMe();
          setUser(res.data);
          setAuthState('authenticated');
          await loadWorkspaces();
        } catch (err) {
          console.error('Session expired or invalid:', err);
          logout();
        }
      } else {
        setAuthState('unauthenticated');
      }
      setLoading(false);
    };
    initAuth();
  }, []);

  const login = async (identifier, password) => {
    setAuthState('authenticating');
    try {
      localStorage.removeItem('rm_token');
      localStorage.removeItem('rm_user');
      const res = await authAPI.login({ identifier, password });
      const { access_token, user: userData } = res.data;
      localStorage.setItem('rm_token', access_token);
      localStorage.setItem('rm_user', JSON.stringify(userData));
      setToken(access_token);
      setUser(userData);
      setAuthState('authenticated');
      await loadWorkspaces();
      return userData;
    } catch (err) {
      setAuthState('unauthenticated');
      throw err;
    }
  };

  const adminLogin = async (identifier, password) => {
    setAuthState('authenticating');
    try {
      localStorage.removeItem('rm_token');
      localStorage.removeItem('rm_user');
      const res = await authAPI.adminLogin({ identifier, password });
      const { access_token, user: userData } = res.data;
      localStorage.setItem('rm_token', access_token);
      localStorage.setItem('rm_user', JSON.stringify(userData));
      setToken(access_token);
      setUser(userData);
      setAuthState('authenticated');
      await loadWorkspaces();
      return userData;
    } catch (err) {
      setAuthState('unauthenticated');
      throw err;
    }
  };

  const loginWithToken = async (jwtToken) => {
    setAuthState('authenticating');
    try {
      localStorage.setItem('rm_token', jwtToken);
      setToken(jwtToken);
      const res = await authAPI.getMe();
      const userData = res.data;
      localStorage.setItem('rm_user', JSON.stringify(userData));
      setUser(userData);
      setAuthState('authenticated');
      await loadWorkspaces();
      return userData;
    } catch (err) {
      logout();
      throw err;
    }
  };

  const register = async (name, email, phoneNumber, password, confirmPassword) => {
    setAuthState('authenticating');
    try {
      const res = await authAPI.register({ 
        name, 
        email, 
        phone_number: phoneNumber, 
        password, 
        confirm_password: confirmPassword 
      });
      const { access_token, user: userData } = res.data;
      localStorage.setItem('rm_token', access_token);
      localStorage.setItem('rm_user', JSON.stringify(userData));
      setToken(access_token);
      setUser(userData);
      setAuthState('authenticated');
      await loadWorkspaces();
      return userData;
    } catch (err) {
      setAuthState('unauthenticated');
      throw err;
    }
  };

  const demoResearcherLogin = async () => {
    setAuthState('authenticating');
    try {
      localStorage.removeItem('rm_token');
      localStorage.removeItem('rm_user');
      setToken(null);
      setUser(null);
      setWorkspaces([]);
      setActiveWorkspace(null);

      const res = await authAPI.demoResearcher();
      const { access_token, user: userData } = res.data;
      localStorage.setItem('rm_token', access_token);
      localStorage.setItem('rm_user', JSON.stringify(userData));
      setToken(access_token);
      setUser(userData);
      setAuthState('authenticated');
      await loadWorkspaces();
      return userData;
    } catch (err) {
      setAuthState('unauthenticated');
      throw err;
    }
  };

  const demoAdminLogin = async () => {
    setAuthState('authenticating');
    try {
      localStorage.removeItem('rm_token');
      localStorage.removeItem('rm_user');
      setToken(null);
      setUser(null);
      setWorkspaces([]);
      setActiveWorkspace(null);

      const res = await authAPI.demoAdmin();
      const { access_token, user: userData } = res.data;
      localStorage.setItem('rm_token', access_token);
      localStorage.setItem('rm_user', JSON.stringify(userData));
      setToken(access_token);
      setUser(userData);
      setAuthState('authenticated');
      await loadWorkspaces();
      return userData;
    } catch (err) {
      setAuthState('unauthenticated');
      throw err;
    }
  };

  const googleLogin = async (googlePayload) => {
    setAuthState('authenticating');
    try {
      localStorage.removeItem('rm_token');
      localStorage.removeItem('rm_user');
      setToken(null);
      setUser(null);
      setWorkspaces([]);
      setActiveWorkspace(null);

      const res = await authAPI.googleLogin(googlePayload);
      const { access_token, user: userData } = res.data;
      localStorage.setItem('rm_token', access_token);
      localStorage.setItem('rm_user', JSON.stringify(userData));
      setToken(access_token);
      setUser(userData);
      setAuthState('authenticated');
      await loadWorkspaces();
      return userData;
    } catch (err) {
      setAuthState('unauthenticated');
      throw err;
    }
  };

  const selectWorkspace = (ws) => {
    setActiveWorkspace(ws);
    setPaperCount(ws.paper_count || 0);
  };

  const updatePaperCount = (count) => {
    setPaperCount(count);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        authState,
        isAuthenticated: authState === 'authenticated' && !!user,
        isAdmin: user?.role?.toLowerCase() === 'admin' || user?.is_admin === true,
        workspaces,
        activeWorkspace,
        paperCount,
        login,
        adminLogin,
        loginWithToken,
        googleLogin,
        register,
        demoResearcherLogin,
        demoAdminLogin,
        logout,
        loadWorkspaces,
        selectWorkspace,
        updatePaperCount,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
