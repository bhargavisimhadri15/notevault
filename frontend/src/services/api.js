import axios from 'axios';

const API_BASE =
  process.env.REACT_APP_API_URL ||
  process.env.REACT_APP_API_BASE ||
  '/api';

const isBrowser = typeof window !== 'undefined';
const isLocalhost = isBrowser && (
  window.location.hostname === 'localhost' ||
  window.location.hostname === '127.0.0.1' ||
  window.location.hostname === '::1'
);

const api = axios.create({
  baseURL: API_BASE,
  headers: { 'Content-Type': 'application/json' }
});

const looksLikeHtml = (value) => (
  typeof value === 'string' &&
  /<!doctype html|<html[\s>]/i.test(value)
);

const misconfiguredApiError = (response) => {
  const err = new Error(
    'API misconfigured: set REACT_APP_API_URL to your backend URL ending with /api, then redeploy (e.g. https://your-backend.com/api).'
  );
  err.code = 'API_MISCONFIGURED';
  err.response = response;
  return err;
};

// Attach token to every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Detect misconfigured API + handle 401
api.interceptors.response.use(
  (response) => {
    const contentType = response.headers?.['content-type'];
    if (looksLikeHtml(response.data) || (typeof contentType === 'string' && contentType.includes('text/html'))) {
      return Promise.reject(misconfiguredApiError(response));
    }
    return response;
  },
  (error) => {
    const status = error.response?.status;
    const contentType = error.response?.headers?.['content-type'];

    // Common production misconfig: REACT_APP_API_URL not set, so the app calls same-origin "/api" (works only in dev via CRA proxy).
    if (!isLocalhost && API_BASE === '/api' && (status === 404 || status === 405)) {
      return Promise.reject(misconfiguredApiError(error.response));
    }

    // Some hosts return HTML error pages for non-2xx responses.
    if (looksLikeHtml(error.response?.data) || (typeof contentType === 'string' && contentType.includes('text/html'))) {
      return Promise.reject(misconfiguredApiError(error.response));
    }

    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// Auth
export const authAPI = {
  register: (data) => api.post('/auth/register', data),
  login: (data) => api.post('/auth/login', data),
  getMe: () => api.get('/auth/me'),
  updateProfile: (data) => api.put('/auth/profile', data)
};

// Notes
export const notesAPI = {
  getAll: (params) => api.get('/notes', { params }),
  getOne: (id) => api.get(`/notes/${id}`),
  create: (data) => api.post('/notes', data),
  update: (id, data) => api.put(`/notes/${id}`, data),
  delete: (id) => api.delete(`/notes/${id}`),
  bulkDelete: (ids) => api.delete('/notes', { data: { ids } }),
  getTags: () => api.get('/notes/meta/tags'),
  getStats: () => api.get('/notes/meta/stats')
};

export default api;
