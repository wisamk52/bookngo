import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import Constants from 'expo-constants';

const buildBaseUrl = (rawUrl) => {
  if (!rawUrl) {
    return null;
  }

  const normalized = rawUrl.replace(/\/$/, '');
  if (normalized.toLowerCase().endsWith('/api')) {
    return normalized;
  }

  return `${normalized}/api`;
};

const resolveApiBaseUrl = () => {
  const envUrl = process.env.EXPO_PUBLIC_API_URL;

  const userDefinedBase = buildBaseUrl(envUrl);
  if (userDefinedBase) {
    return userDefinedBase;
  }

  const expoHost = (() => {
    const hostUri = Constants.expoConfig?.hostUri
      || Constants.manifest2?.extra?.expoClient?.hostUri
      || Constants.manifest?.hostUri
      || Constants.experienceUrl;

    if (!hostUri) {
      return null;
    }

    const withoutProtocol = hostUri.replace(/^[a-z]+:\/\//i, '');
    const [rawHost] = withoutProtocol.split(':');
    if (!rawHost) {
      return null;
    }

    return `http://${rawHost}:3000`;
  })();

  const expoResolved = buildBaseUrl(expoHost);
  if (expoResolved) {
    return expoResolved;
  }

  const fallbackHost = Platform.select({
    ios: 'http://localhost:3000',
    android: 'http://10.0.2.2:3000',
    default: 'http://localhost:3000',
  });

  return buildBaseUrl(fallbackHost);
};

const BASE_URL = resolveApiBaseUrl();

// Create axios instance
const api = axios.create({
  baseURL: BASE_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to add auth token
api.interceptors.request.use(
  async (config) => {
    try {
      const token = await AsyncStorage.getItem('authToken');
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    } catch (error) {
      console.error('Error getting auth token:', error);
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor to handle auth errors
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (error.response?.status === 401) {
      // Token expired or invalid, clear storage
      await AsyncStorage.removeItem('authToken');
      await AsyncStorage.removeItem('userProfile');
      // You might want to redirect to login screen here
    }
    return Promise.reject(error);
  }
);

// Auth API calls
export const authAPI = {
  register: (userData) => api.post('/auth/register', userData),
  login: (credentials) => api.post('/auth/login', credentials),
  getProfile: () => api.get('/auth/profile'),
  changePassword: (passwordData) => api.put('/auth/change-password', passwordData),
  refreshToken: () => api.post('/auth/refresh-token'),
};

// Business Owner API calls
export const businessOwnerAPI = {
  updateProfile: (profileData) =>
    api.put('/business-owners/profile', buildBusinessProfileFormData(profileData), multipartConfig),
  getProfile: () => api.get('/business-owners/profile'),
  getDashboard: () => api.get('/business-owners/dashboard'),
  getAppointments: (params) => api.get('/business-owners/appointments', { params }),
  updateAppointmentStatus: (appointmentId, status) => 
    api.put(`/business-owners/appointments/${appointmentId}/status`, { status }),
  search: (params) => api.get('/business-owners/search', { params }),
  getPublicProfile: (businessOwnerId) => api.get(`/business-owners/${businessOwnerId}`),
};

// Customer API calls
export const customerAPI = {
  updateProfile: (profileData) =>
    api.put('/customers/profile', buildCustomerProfileFormData(profileData), multipartConfig),
  getProfile: () => api.get('/customers/profile'),
  getDashboard: () => api.get('/customers/dashboard'),
  getAppointments: (params) => api.get('/customers/appointments', { params }),
  getBookingHistory: (params) => api.get('/customers/booking-history', { params }),
  cancelAppointment: (appointmentId) => 
    api.put(`/customers/appointments/${appointmentId}/cancel`),
  getFavorites: () => api.get('/customers/favorites'),
  addFavorite: (serviceId) => api.post('/customers/favorites', { service_id: serviceId }),
  removeFavorite: (serviceId) => api.delete(`/customers/favorites/${serviceId}`),
  getFavoriteBusinesses: () => api.get('/customers/favorite-businesses'),
  addFavoriteBusiness: (businessOwnerId) =>
    api.post('/customers/favorite-businesses', { business_owner_id: businessOwnerId }),
  removeFavoriteBusiness: (businessOwnerId) =>
    api.delete(`/customers/favorite-businesses/${businessOwnerId}`),
  getPreferences: () => api.get('/customers/preferences'),
  updatePreferences: (payload) => api.put('/customers/preferences', payload),
};

const buildServiceFormData = (serviceData = {}) => {
  const formData = new FormData();

  const appendField = (key, value) => {
    if (value === undefined || value === null) {
      return;
    }
    formData.append(key, value);
  };

  appendField('name', serviceData.name ?? '');
  appendField('description', serviceData.description ?? '');
  appendField('price', String(serviceData.price ?? ''));
  appendField('duration_minutes', String(serviceData.duration_minutes ?? ''));

  if (serviceData.image) {
    const { uri, name, type } = serviceData.image;
    if (uri) {
      formData.append('image', {
        uri,
        name: name || 'service-image.jpg',
        type: type || 'image/jpeg',
      });
    }
  } else if (serviceData.image_url !== undefined) {
    appendField('image_url', serviceData.image_url);
  }

  return formData;
};

const appendStringField = (formData, key, value) => {
  if (value === undefined || value === null) {
    return;
  }
  formData.append(key, String(value));
};

const buildBusinessProfileFormData = (profileData = {}) => {
  const formData = new FormData();

  appendStringField(formData, 'business_name', profileData.business_name ?? '');
  appendStringField(formData, 'category_id', profileData.category_id);
  appendStringField(formData, 'contact_info', profileData.contact_info);
  appendStringField(formData, 'description', profileData.description);

  if (profileData.location !== undefined) {
    if (profileData.location === null) {
      formData.append('location', '');
    } else if (typeof profileData.location === 'object') {
      formData.append('location', JSON.stringify(profileData.location));
    } else {
      appendStringField(formData, 'location', profileData.location);
    }
  }

  if (profileData.logo?.uri) {
    const { uri, name, type } = profileData.logo;
    formData.append('logo', {
      uri,
      name: name || 'business-logo.jpg',
      type: type || 'image/jpeg',
    });
  }

  if (profileData.remove_logo !== undefined) {
    appendStringField(formData, 'remove_logo', profileData.remove_logo ? 'true' : 'false');
  }

  return formData;
};

const buildCustomerProfileFormData = (profileData = {}) => {
  const formData = new FormData();

  appendStringField(formData, 'first_name', profileData.first_name ?? '');
  appendStringField(formData, 'last_name', profileData.last_name ?? '');

  if (profileData.profile_image?.uri) {
    const { uri, name, type } = profileData.profile_image;
    formData.append('profile_image', {
      uri,
      name: name || 'profile-image.jpg',
      type: type || 'image/jpeg',
    });
  }

  if (profileData.remove_profile_image !== undefined) {
    appendStringField(
      formData,
      'remove_profile_image',
      profileData.remove_profile_image ? 'true' : 'false'
    );
  }

  return formData;
};

const multipartConfig = {
  headers: {
    'Content-Type': 'multipart/form-data',
  },
};

// Service API calls
export const serviceAPI = {
  create: (serviceData) => api.post('/services', buildServiceFormData(serviceData), multipartConfig),
  getMyServices: () => api.get('/services/my-services'),
  getById: (serviceId) => api.get(`/services/${serviceId}`),
  update: (serviceId, serviceData) => api.put(`/services/${serviceId}`, buildServiceFormData(serviceData), multipartConfig),
  delete: (serviceId) => api.delete(`/services/${serviceId}`),
  search: (params) => api.get('/services/search', { params }),
  getByBusinessOwner: (businessOwnerId) => 
    api.get(`/services/business-owner/${businessOwnerId}`),
};

// Appointment API calls
export const appointmentAPI = {
  create: (appointmentData) => api.post('/appointments', appointmentData),
  getById: (appointmentId) => api.get(`/appointments/${appointmentId}`),
  updateStatus: (appointmentId, status) => 
    api.put(`/appointments/${appointmentId}/status`, { status }),
  cancel: (appointmentId) => api.put(`/appointments/${appointmentId}/cancel`),
  getAvailableSlots: (serviceId, date) => 
    api.get(`/appointments/services/${serviceId}/available-slots`, { params: { date } }),
};

// Category API calls
export const categoryAPI = {
  getAll: () => api.get('/categories'),
  getById: (categoryId) => api.get(`/categories/${categoryId}`),
  getWithStats: () => api.get('/categories/stats'),
  create: (categoryData) => api.post('/categories', categoryData),
  update: (categoryId, categoryData) => api.put(`/categories/${categoryId}`, categoryData),
  delete: (categoryId) => api.delete(`/categories/${categoryId}`),
};

// Notification API calls
export const notificationAPI = {
  getAll: (params) => api.get('/notifications', { params }),
  getUnreadCount: () => api.get('/notifications/unread-count'),
  markAsRead: (notificationId) => api.put(`/notifications/${notificationId}/read`),
  markAllAsRead: () => api.put('/notifications/mark-all-read'),
  delete: (notificationId) => api.delete(`/notifications/${notificationId}`),
  create: (notificationData) => api.post('/notifications', notificationData),
};

// Chat API calls
export const chatAPI = {
  listConversations: (params) => api.get('/chat/conversations', { params }),
  fetchConversation: (otherUserId, params) =>
    api.get(`/chat/conversations/${otherUserId}/messages`, { params }),
  sendMessage: ({ recipient_id, body }) =>
    api.post('/chat/messages', { recipient_id, body }),
  markAsRead: (conversationId, messageIds) =>
    api.post(`/chat/conversations/${conversationId}/read`, { messageIds }),
};

export const businessRatingAPI = {
  submit: (businessOwnerId, { rating, comment }) =>
    api.post(`/business-owners/${businessOwnerId}/ratings`, { rating, comment }),
  getRatings: (businessOwnerId) =>
    api.get(`/business-owners/${businessOwnerId}/ratings`),
};

// Availability API calls
export const availabilityAPI = {
  getMine: () => api.get('/business-owners/availability'),
  create: (slot) => api.post('/business-owners/availability', slot),
  update: (availabilityId, slot) => api.put(`/business-owners/availability/${availabilityId}`, slot),
  delete: (availabilityId) => api.delete(`/business-owners/availability/${availabilityId}`),
  getByBusinessOwner: (businessOwnerId) => api.get(`/business-owners/${businessOwnerId}/availability`),
};

// Helper function to handle API errors
export const handleAPIError = (error) => {
  if (error.response) {
    // Server responded with error status
    const data = error.response.data;
    if (data?.message) {
      return data.message;
    }
    if (Array.isArray(data?.errors) && data.errors.length > 0) {
      return data.errors.map((err) => err.msg || err.message).join('\n');
    }
    if (typeof data === 'string') {
      return data;
    }
    return `Request failed with status ${error.response.status}`;
  } else if (error.request) {
    // Request was made but no response received
    return 'Unable to reach the server. Please check your network connection and ensure the API is accessible.';
  } else {
    // Something else happened
    return error.message || 'An unexpected error occurred';
  }
};

export const API_BASE_URL = BASE_URL;

export default api;
