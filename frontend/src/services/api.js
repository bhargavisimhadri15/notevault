import axios from 'axios';

const API_BASE =
  process.env.REACT_APP_API_URL ||
  process.env.REACT_APP_API_BASE ||
  '/api';

const api = axios.create({
  baseURL: API_BASE,
  headers: { 'Content-Type': 'application/json' }
});

const looksLikeHtml = (value) => (
  typeof value === 'string' &&
  /<!doctype html|<html[\s>]/i.test(value)
);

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
      const err = new Error(
        'API misconfigured: received HTML instead of JSON. Set REACT_APP_API_URL to your backend URL ending with /api.'
      );
      err.code = 'API_HTML_RESPONSE';
      err.response = response;
      return Promise.reject(err);
    }
    return response;
  },
  (error) => {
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
