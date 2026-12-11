import axios from 'axios';

const resolveApiBaseUrl = () => {
  const raw = import.meta.env.VITE_API_URL?.trim();
  if (!raw) return '/api';
  const normalized = raw.replace(/\/+$/, '');
  if (!normalized) return '/api';
  return normalized.endsWith('/api') ? normalized : `${normalized}/api`;
};

const api = axios.create({
  baseURL: resolveApiBaseUrl()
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
  updateProfile: (profileData) => api.put('/auth/profile', profileData),
  addSubject: (subject) => api.post('/auth/subjects', { subject }),
  deleteSubject: (subject) => api.delete(`/auth/subjects/${encodeURIComponent(subject)}`)
};

export const matchAPI = {
  getMatches: (subject = 'all', filterGhosting = true) =>
    api.get(`/matches?subject=${encodeURIComponent(subject)}&filterGhosting=${filterGhosting}`)
};

export const sessionAPI = {
  getCurrentSession: () => api.get('/sessions/current'),
  getSession: (id) => api.get(`/sessions/${id}`),
  createSession: (payload) => api.post('/sessions', payload),
  acceptSession: (id) => api.post(`/sessions/${id}/accept`),
  declineSession: (id) => api.post(`/sessions/${id}/decline`),
  getPendingInvitations: () => api.get('/sessions/invitations/pending'),
  addTask: (sessionId, title) => api.post(`/sessions/${sessionId}/tasks`, { title }),
  toggleTask: (sessionId, taskId) => api.patch(`/sessions/${sessionId}/tasks/${taskId}/toggle`),
  checkin: (sessionId) => api.post(`/sessions/${sessionId}/checkin`),
  cancel: (sessionId) => api.post(`/sessions/${sessionId}/cancel`),
  getChatMessages: (sessionId) => api.get(`/sessions/${sessionId}/chat`),
  sendChatMessage: (sessionId, message, senderName, senderId) =>
    api.post(`/sessions/${sessionId}/chat`, { message, senderName, senderId }),
  invitePeer: (sessionId, payload) => api.post(`/sessions/${sessionId}/invite-peer`, payload),
  voteEndSession: (sessionId) => api.post(`/sessions/${sessionId}/vote-end`),
  cancelVoteEnd: (sessionId) => api.post(`/sessions/${sessionId}/cancel-vote-end`)
};

export const reliabilityAPI = {
  getReliability: () => api.get('/reliability'),
  applyGhostPenalty: () => api.post('/reliability/ghost-penalty')
};

export default api;
