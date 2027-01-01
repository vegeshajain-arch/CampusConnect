import axios from 'axios';

export const TOKEN_STORAGE_KEY = 'campusconnect_token';
export const UNAUTHORIZED_EVENT = 'campusconnect:unauthorized';

export const getStoredToken = () => localStorage.getItem(TOKEN_STORAGE_KEY);

export const setStoredToken = (token) => {
  if (typeof token === 'string' && token.trim()) {
    localStorage.setItem(TOKEN_STORAGE_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
  }
};

export const clearStoredToken = () => {
  localStorage.removeItem(TOKEN_STORAGE_KEY);
};

const resolveApiBaseUrl = () => {
  const configured = import.meta.env.VITE_API_BASE_URL?.trim();
  if (configured) {
    return configured.replace(/\/+$/, '');
  }
  if (import.meta.env.DEV) {
    return 'http://localhost:5000/api';
  }
  // In production builds, never silently fall back to localhost
  console.warn(
    '[CampusConnect] VITE_API_BASE_URL is not configured. Falling back to relative /api path.'
  );
  return '/api';
};

const API_BASE_URL = resolveApiBaseUrl();

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token = getStoredToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  } else if (config.headers?.Authorization) {
    delete config.headers.Authorization;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status;
    const requestUrl = error?.config?.url || '';
    const isAuthAttempt =
      requestUrl.includes('/auth/login') || requestUrl.includes('/auth/register');

    if (status === 401 && !isAuthAttempt) {
      // Only invalidate the session if the failing request used the current stored token
      const sentAuthHeader = error?.config?.headers?.Authorization || '';
      const currentToken = getStoredToken();
      if (!currentToken || sentAuthHeader === `Bearer ${currentToken}`) {
        window.dispatchEvent(new CustomEvent(UNAUTHORIZED_EVENT));
      }
    }
    return Promise.reject(error);
  }
);

export const getErrorMessage = (error, fallback = 'Something went wrong. Please try again.') => {
  if (error?.code === 'ECONNABORTED') {
    return 'Request timed out. Please check your connection and try again.';
  }
  if (!error?.response && error?.message === 'Network Error') {
    return 'Unable to reach the server. Please verify your internet connection.';
  }
  return error?.response?.data?.message || error?.message || fallback;
};

export const checkApiHealth = async () => {
  const { data } = await api.get('/health');
  return data;
};

export default api;
