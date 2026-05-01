import api from './axios';

// ─── Auth API ──────────────────────────────────────────────────────────────────
export const authAPI = {
  register: (data) => api.post('/auth/register', data),
  verifyEmail: (data) => api.post('/auth/verify-email', data),
  resendOtp: (userId) => api.post('/auth/resend-otp', { userId }),
  login: (data) => api.post('/auth/login', data),
  logout: () => api.post('/auth/logout'),
  forgotPassword: (email) => api.post('/auth/forgot-password', { email }),
  resetPassword: (token, password) => api.post(`/auth/reset-password/${token}`, { password }),
  getMe: () => api.get('/auth/me'),
};

// ─── User API ─────────────────────────────────────────────────────────────────
export const userAPI = {
  getProfile: () => api.get('/users/profile'),
  updateProfile: (data) => api.put('/users/profile', data, { headers: { 'Content-Type': 'multipart/form-data' } }),
  changePassword: (data) => api.put('/users/change-password', data),
  getSavedEvents: (params) => api.get('/users/saved-events', { params }),
  saveEvent: (eventId) => api.post(`/users/saved-events/${eventId}`),
  unsaveEvent: (eventId) => api.delete(`/users/saved-events/${eventId}`),
  getMyBookings: (params) => api.get('/users/bookings', { params }),
  getNotifications: (params) => api.get('/users/notifications', { params }),
  markAllRead: () => api.put('/users/notifications/read-all'),
  applyAsOrganizer: (data) => api.post('/users/apply-organizer', data),
};

// ─── Event API ────────────────────────────────────────────────────────────────
export const eventAPI = {
  discover: (params) => api.get('/events', { params }),
  getFeatured: () => api.get('/events/featured'),
  getTrending: (params) => api.get('/events/trending', { params }),
  getCategories: () => api.get('/events/categories'),
  getCities: () => api.get('/events/cities'),
  search: (params) => api.get('/events/search', { params }),
  getBySlug: (slug) => api.get(`/events/${slug}`),
  getReviews: (slug, params) => api.get(`/events/${slug}/reviews`, { params }),
  writeReview: (slug, data) => api.post(`/events/${slug}/reviews`, data),
};

// ─── Booking API ──────────────────────────────────────────────────────────────
export const bookingAPI = {
  initiate: (data) => api.post('/bookings/initiate', data),
  verify: (data) => api.post('/bookings/verify', data),
  getBooking: (bookingId) => api.get(`/bookings/${bookingId}`),
  cancelBooking: (bookingId, reason) => api.post(`/bookings/${bookingId}/cancel`, { reason }),
};

// ─── Organizer API ────────────────────────────────────────────────────────────
export const organizerAPI = {
  getDashboard: () => api.get('/organizer/dashboard'),
  getMyEvents: (params) => api.get('/organizer/events', { params }),
  createEvent: (data) => api.post('/organizer/events', data, { headers: { 'Content-Type': 'multipart/form-data' } }),
  updateEvent: (id, data) => api.put(`/organizer/events/${id}`, data, { headers: { 'Content-Type': 'multipart/form-data' } }),
  submitEvent: (id) => api.post(`/organizer/events/${id}/submit`),
  cancelEvent: (id) => api.post(`/organizer/events/${id}/cancel`),
  getAttendees: (id, params) => api.get(`/organizer/events/${id}/attendees`, { params }),
  checkIn: (id, qrCode) => api.post(`/organizer/events/${id}/check-in`, { qrCode }),
  getAnalytics: (id) => api.get(`/organizer/events/${id}/analytics`),
  requestPayout: (eventIds) => api.post('/organizer/payouts/request', { eventIds }),
  updateProfile: (data) => api.put('/organizer/profile', data, { headers: { 'Content-Type': 'multipart/form-data' } }),
};

// ─── Admin API ────────────────────────────────────────────────────────────────
export const adminAPI = {
  getDashboard: () => api.get('/admin/dashboard'),
  getUsers: (params) => api.get('/admin/users', { params }),
  banUser: (id, reason) => api.put(`/admin/users/${id}/ban`, { reason }),
  unbanUser: (id) => api.put(`/admin/users/${id}/unban`),
  getApplications: (params) => api.get('/admin/organizer-applications', { params }),
  approveOrganizer: (id) => api.put(`/admin/organizer-applications/${id}/approve`),
  rejectOrganizer: (id, reason) => api.put(`/admin/organizer-applications/${id}/reject`, { reason }),
  getEvents: (params) => api.get('/admin/events', { params }),
  approveEvent: (id) => api.put(`/admin/events/${id}/approve`),
  rejectEvent: (id, reason) => api.put(`/admin/events/${id}/reject`, { reason }),
  featureEvent: (id, data) => api.put(`/admin/events/${id}/feature`, data),
  getPayouts: (params) => api.get('/admin/payouts', { params }),
  processPayout: (id, data) => api.put(`/admin/payouts/${id}/process`, data),
  getReviews: (params) => api.get('/admin/reviews', { params }),
  deleteReview: (id) => api.delete(`/admin/reviews/${id}`),
};
