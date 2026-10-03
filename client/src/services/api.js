import axios from 'axios';

const api = axios.create({
  baseURL: '/api'
});

// Intercept requests to attach JWT Token
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('studysync_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export const authAPI = {
  login: (email, password) => api.post('/auth/login', { email, password }),
  register: (userData) => api.post('/auth/register', userData),
  getMe: () => api.get('/auth/me'),
  updateProfile: (profileData) => api.put('/auth/profile', profileData)
};

export const matchAPI = {
  getMatches: (subject = 'all', filterGhosting = true) =>
    api.get(`/matches?subject=${encodeURIComponent(subject)}&filterGhosting=${filterGhosting}`)
};

export const sessionAPI = {
  getCurrentSession: () => api.get('/sessions/current'),
  getSession: (id) => api.get(`/sessions/${id}`),
  createSession: (payload) => api.post('/sessions', payload),
  addTask: (sessionId, title) => api.post(`/sessions/${sessionId}/tasks`, { title }),
  toggleTask: (sessionId, taskId) => api.patch(`/sessions/${sessionId}/tasks/${taskId}/toggle`),
  checkin: (sessionId) => api.post(`/sessions/${sessionId}/checkin`),
  cancel: (sessionId) => api.post(`/sessions/${sessionId}/cancel`)
};

export const reliabilityAPI = {
  getReliability: () => api.get('/reliability'),
  applyGhostPenalty: () => api.post('/reliability/ghost-penalty')
};

export default api;
