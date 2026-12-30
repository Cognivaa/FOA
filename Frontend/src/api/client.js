const RAW_BACKEND_URL = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');
export const API_BASE = RAW_BACKEND_URL ? `${RAW_BACKEND_URL}/api/v1` : '/api/v1';

/**
 * Lightweight pre-warm ping so sleeping free-tier servers start booting before form submit
 */
export const wakeBackend = () =>
  fetch(`${API_BASE}/health`, { method: 'GET', cache: 'no-store' });

export const getStoredTokens = () => ({
  accessToken: localStorage.getItem('foa_access_token'),
  refreshToken: localStorage.getItem('foa_refresh_token'),
  activeCompanyId: localStorage.getItem('foa_active_company_id'),
  activeOrganizationId: localStorage.getItem('foa_active_org_id'),
});

export const setStoredTokens = ({ accessToken, refreshToken, companyId, organizationId }) => {
  if (accessToken) localStorage.setItem('foa_access_token', accessToken);
  if (refreshToken) localStorage.setItem('foa_refresh_token', refreshToken);
  if (companyId) localStorage.setItem('foa_active_company_id', companyId);
  if (organizationId) localStorage.setItem('foa_active_org_id', organizationId);
};

export const clearStoredTokens = () => {
  localStorage.removeItem('foa_access_token');
  localStorage.removeItem('foa_refresh_token');
  localStorage.removeItem('foa_active_company_id');
  localStorage.removeItem('foa_active_org_id');
  localStorage.removeItem('foa_user');
  localStorage.removeItem('foa_session_cache');
};

/**
 * Core API request wrapper
 */
export const apiRequest = async (endpoint, options = {}) => {
  const { accessToken, activeCompanyId, activeOrganizationId } = getStoredTokens();

  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };

  if (accessToken) {
    headers['Authorization'] = `Bearer ${accessToken}`;
  }
  if (activeCompanyId) {
    headers['x-company-id'] = activeCompanyId;
  }
  if (activeOrganizationId) {
    headers['x-organization-id'] = activeOrganizationId;
  }

  const url = endpoint.startsWith('http') ? endpoint : `${API_BASE}${endpoint}`;

  const response = await fetch(url, {
    ...options,
    headers,
  });

  // Handle token expired (401)
  if (
    response.status === 401 &&
    !options._isRetry &&
    !endpoint.includes('/auth/login') &&
    !endpoint.includes('/auth/refresh-token')
  ) {
    const { refreshToken } = getStoredTokens();
    if (refreshToken) {
      try {
        const refreshRes = await fetch(`${API_BASE}/auth/refresh-token`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ refreshToken }),
        });

        if (refreshRes.ok) {
          const newTokens = await refreshRes.json();
          setStoredTokens({
            accessToken: newTokens.data.accessToken,
            refreshToken: newTokens.data.refreshToken,
          });

          return apiRequest(endpoint, { ...options, _isRetry: true });
        } else {
          clearStoredTokens();
          window.location.href = '/login';
        }
      } catch {
        clearStoredTokens();
        window.location.href = '/login';
      }
    } else {
      clearStoredTokens();
      window.location.href = '/login';
    }
  }

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    let message = data.message || 'Request failed';
    if (data.details && Array.isArray(data.details) && data.details.length > 0) {
      const detailMessages = data.details
        .map((d) => (d.field ? `${d.field}: ${d.message}` : d.message))
        .join(', ');
      message = `${message}: ${detailMessages}`;
    }
    const error = new Error(message);
    error.status = response.status;
    error.data = data;
    error.response = { data, status: response.status };
    throw error;
  }

  return data;
};

/**
 * Axios-compatible helper interface
 */
export const api = {
  get: (endpoint, { params, headers } = {}) => {
    let url = endpoint;
    if (params) {
      const q = new URLSearchParams();
      Object.entries(params).forEach(([k, v]) => {
        if (v !== undefined && v !== null && v !== '') q.append(k, v);
      });
      const qs = q.toString();
      if (qs) url += (url.includes('?') ? '&' : '?') + qs;
    }
    return apiRequest(url, { method: 'GET', headers }).then((res) => ({ data: res }));
  },
  post: (endpoint, body, { headers } = {}) =>
    apiRequest(endpoint, {
      method: 'POST',
      body: JSON.stringify(body),
      headers,
    }).then((res) => ({ data: res })),
  patch: (endpoint, body, { headers } = {}) =>
    apiRequest(endpoint, {
      method: 'PATCH',
      body: JSON.stringify(body),
      headers,
    }).then((res) => ({ data: res })),
  put: (endpoint, body, { headers } = {}) =>
    apiRequest(endpoint, {
      method: 'PUT',
      body: JSON.stringify(body),
      headers,
    }).then((res) => ({ data: res })),
  delete: (endpoint, { headers } = {}) =>
    apiRequest(endpoint, {
      method: 'DELETE',
      headers,
    }).then((res) => ({ data: res })),
};

export default api;
