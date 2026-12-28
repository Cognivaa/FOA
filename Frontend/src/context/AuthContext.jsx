import React, { createContext, useContext, useState, useEffect } from 'react';
import {
  apiRequest,
  getStoredTokens,
  setStoredTokens,
  clearStoredTokens,
} from '../api/client';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [organization, setOrganization] = useState(null);
  const [activeCompany, setActiveCompany] = useState(null);
  const [authorizedCompanies, setAuthorizedCompanies] = useState([]);
  const [loading, setLoading] = useState(true);

  // Initialize auth state from local storage and backend
  useEffect(() => {
    const initAuth = async () => {
      const { accessToken } = getStoredTokens();
      if (!accessToken) {
        setLoading(false);
        return;
      }

      try {
        const [meRes, companiesRes, orgRes] = await Promise.all([
          apiRequest('/auth/me'),
          apiRequest('/auth/companies').catch(() => ({ data: [] })),
          apiRequest('/organizations/current').catch(() => ({ data: null })),
        ]);

        setUser(meRes.data);
        const companies = companiesRes.data?.map((a) => a.company) || [];
        setAuthorizedCompanies(companies);

        if (orgRes?.data) {
          setOrganization(orgRes.data);
        }

        const storedCompanyId = localStorage.getItem('foa_active_company_id');
        const selected =
          companies.find((c) => c.id === storedCompanyId) || companies[0] || null;

        setActiveCompany(selected);
        if (selected) {
          localStorage.setItem('foa_active_company_id', selected.id);
        }
      } catch (err) {
        console.error('Failed to restore session:', err);
        clearStoredTokens();
      } finally {
        setLoading(false);
      }
    };

    initAuth();
  }, []);

  const login = async (email, password) => {
    const res = await apiRequest('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });

    setStoredTokens({
      accessToken: res.data.accessToken,
      refreshToken: res.data.refreshToken,
      companyId: res.data.companyId,
      organizationId: res.data.organizationId,
    });

    setUser(res.data.user);

    // Load full profile, companies, and organization
    const [companiesRes, orgRes] = await Promise.all([
      apiRequest('/auth/companies').catch(() => ({ data: [] })),
      apiRequest('/organizations/current').catch(() => ({ data: null })),
    ]);

    const companies = companiesRes.data?.map((a) => a.company) || [];
    setAuthorizedCompanies(companies);
    if (orgRes?.data) setOrganization(orgRes.data);

    const active =
      companies.find((c) => c.id === res.data.companyId) || companies[0] || null;
    setActiveCompany(active);
    if (active) localStorage.setItem('foa_active_company_id', active.id);

    return res.data;
  };

  const register = async (registerData) => {
    const res = await apiRequest('/auth/register', {
      method: 'POST',
      body: JSON.stringify(registerData),
    });

    setStoredTokens({
      accessToken: res.data.accessToken,
      refreshToken: res.data.refreshToken,
      companyId: res.data.company.id,
      organizationId: res.data.organization.id,
    });

    setUser(res.data.user);
    setOrganization(res.data.organization);
    setActiveCompany(res.data.company);
    setAuthorizedCompanies([res.data.company]);

    return res.data;
  };

  const logout = async () => {
    try {
      const { refreshToken } = getStoredTokens();
      if (refreshToken) {
        await apiRequest('/auth/logout', {
          method: 'POST',
          body: JSON.stringify({ refreshToken }),
        });
      }
    } catch (e) {
      console.error('Logout error:', e);
    } finally {
      clearStoredTokens();
      setUser(null);
      setOrganization(null);
      setActiveCompany(null);
      setAuthorizedCompanies([]);
      window.location.href = '/login';
    }
  };

  const switchCompany = async (companyId) => {
    if (!organization) return;
    const res = await apiRequest('/auth/switch-company', {
      method: 'POST',
      body: JSON.stringify({
        organizationId: organization.id,
        companyId,
      }),
    });

    setStoredTokens({
      accessToken: res.data.accessToken,
      refreshToken: res.data.refreshToken,
      companyId: res.data.company.id,
      organizationId: organization.id,
    });

    setActiveCompany(res.data.company);
    window.location.reload(); // Reload context for clean active company state
  };

  const markPasswordChanged = () => {
    setUser((prev) => (prev ? { ...prev, mustChangePassword: false } : prev));
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        organization,
        activeCompany,
        authorizedCompanies,
        loading,
        login,
        register,
        logout,
        switchCompany,
        markPasswordChanged,
        isAuthenticated: !!user,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

