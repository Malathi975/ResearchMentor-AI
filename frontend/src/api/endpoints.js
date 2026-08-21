import apiClient from './client';

export const authAPI = {
  login: (data) => apiClient.post('/auth/login', data),
  adminLogin: (data) => apiClient.post('/auth/admin/login', data),
  googleLogin: (data) => apiClient.post('/auth/google', data),
  getGoogleAuthUrl: () => apiClient.get('/auth/google/url'),
  register: (data) => apiClient.post('/auth/register', data),
  getMe: () => apiClient.get('/auth/me'),
  forgotPassword: (data) => apiClient.post('/auth/forgot-password', data),
  resetPassword: (data) => apiClient.post('/auth/reset-password', data),
  logout: () => apiClient.post('/auth/logout'),
  demoResearcher: () => apiClient.post('/auth/demo/researcher'),
  demoAdmin: () => apiClient.post('/auth/demo/admin'),
};

export const adminAPI = {
  getStats: () => apiClient.get('/admin/stats'),
  getUsers: () => apiClient.get('/admin/users'),
  getPapers: () => apiClient.get('/admin/papers'),
  getQueries: () => apiClient.get('/admin/queries'),
  updateUserRole: (userId, data) => apiClient.put(`/admin/users/${userId}/role`, data),
  deleteUser: (userId) => apiClient.delete(`/admin/users/${userId}`),
  getFeedback: () => apiClient.get('/admin/feedback'),
  getConfig: () => apiClient.get('/admin/config'),
};

export const papersAPI = {
  list: (workspaceId) => apiClient.get('/papers', { params: { workspace_id: workspaceId } }),
  get: (id) => apiClient.get(`/papers/${id}`),
  upload: (formData) => apiClient.post('/papers/upload', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  }),
  delete: (id) => apiClient.delete(`/papers/${id}`),
  getSummary: (id) => apiClient.post(`/papers/${id}/summary`),
  askQuestion: (id, question) => apiClient.post(`/papers/${id}/ask`, { question, paper_id: id }),
};

export const searchAPI = {
  searchArxiv: (query, limit = 8) => apiClient.get('/search/papers', { params: { q: query, limit } }),
  importPaper: (paperData, workspaceId) => apiClient.post('/search/import', paperData, { params: { workspace_id: workspaceId } }),
};

export const comparisonAPI = {
  compare: (data) => apiClient.post('/comparisons', data),
  list: (workspaceId) => apiClient.get('/comparisons', { params: { workspace_id: workspaceId } }),
  get: (id) => apiClient.get(`/comparisons/${id}`),
};

export const gapsAPI = {
  detect: (data) => apiClient.post('/gaps/detect', data),
  list: (workspaceId) => apiClient.get('/gaps', { params: { workspace_id: workspaceId } }),
  get: (id) => apiClient.get(`/gaps/${id}`),
};

export const guidanceAPI = {
  generate: (data) => apiClient.post('/guidance', data),
  get: (id) => apiClient.get(`/guidance/${id}`),
};

export const reviewAPI = {
  draft: (data) => apiClient.post('/literature-review/draft', data),
  list: (workspaceId) => apiClient.get('/literature-review', { params: { workspace_id: workspaceId } }),
};

export const citationsAPI = {
  generate: (data) => apiClient.post('/citations/generate', data),
  listSaved: () => apiClient.get('/citations/saved'),
};

export const workspacesAPI = {
  list: () => apiClient.get('/workspaces'),
  create: (data) => apiClient.post('/workspaces', data),
  get: (id) => apiClient.get(`/workspaces/${id}`),
  delete: (id) => apiClient.delete(`/workspaces/${id}`),
};

export const feedbackAPI = {
  submit: (data) => apiClient.post('/feedback', data),
  getMy: () => apiClient.get('/feedback/my'),
};

export const reportsAPI = {
  generate: (workspaceId) => apiClient.get('/reports/generate', { params: { workspace_id: workspaceId } }),
  downloadUrl: (workspaceId) => `${apiClient.defaults.baseURL || 'http://127.0.0.1:8080/api'}/reports/download?workspace_id=${workspaceId || ''}`,
};
