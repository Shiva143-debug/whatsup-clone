import axios from 'axios';

const API_BASE_URL = 'http://localhost:5001/api';

// Create axios instance
const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to add auth token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor to handle errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// Auth API
export const authAPI = {
  login: (phoneNumber, password) => api.post('/auth/login', { phoneNumber, password }),
  register: (username, phoneNumber, email, password) => api.post('/auth/register', { username, phoneNumber, email, password }),
  logout: () => api.post('/auth/logout'),
  getCurrentUser: () => api.get('/auth/me'),
};

// Users API
export const usersAPI = {
  getAllUsers: () => api.get('/users/all'),
  getContacts: () => api.get('/users'),
  getUserById: (id) => api.get(`/users/${id}`),
  updateAvatar: (formData) => {
    return api.post('/users/update-avatar', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
  },
  removeAvatar: () => api.delete('/users/remove-avatar'),
  updateProfile: (payload) => api.put('/users/profile', payload),
};

// Settings API
export const settingsAPI = {
  setWallpaper: (formData) => api.post('/settings/wallpaper', formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }),
  clearWallpaper: () => api.delete('/settings/wallpaper'),
  clearChat: (otherUserId) => api.delete(`/settings/clear-chat/${otherUserId}`)
};

// Messages API
export const messagesAPI = {
  getMessages: (userId) => api.get(`/messages/${userId}`),
  sendMessage: (receiverId, messageText) => api.post('/messages', { receiverId, messageText }),
  getConversations: () => api.get('/messages'),
  editMessage: (messageId, messageText) => api.put(`/messages/${messageId}`, { messageText }),
  deleteMessage: (messageId) => api.delete(`/messages/${messageId}`),
  replyMessage: (receiverId, messageText, replyToMessageId, fileData = null) => 
    api.post('/messages/reply', { receiverId, messageText, replyToMessageId, fileData }),
  forwardMessage: (messageId, receiverIds) => 
    api.post('/messages/forward', { messageId, receiverIds }),
};

// Contacts API
export const contactsAPI = {
  getContacts: () => api.get('/contacts'),
  addContact: (phoneNumber, contactName) => api.post('/contacts/add', { phoneNumber, contactName }),
  removeContact: (contactId) => api.delete(`/contacts/${contactId}`),
  searchUser: (phoneNumber) => api.get(`/contacts/search/${phoneNumber}`),
};

export default api;