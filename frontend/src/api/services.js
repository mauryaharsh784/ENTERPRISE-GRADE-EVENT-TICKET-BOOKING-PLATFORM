import { apiClient, refreshSession } from './client';

export const authApi = {
  register: (payload) => apiClient.post('/auth/register', payload).then((r) => r.data),
  login: (payload) => apiClient.post('/auth/login', payload).then((r) => r.data),
  refresh: () => refreshSession(),
  logout: () => apiClient.post('/auth/logout').then((r) => r.data),
  me: () => apiClient.get('/auth/me').then((r) => r.data),
  forgotPassword: (payload) => apiClient.post('/auth/forgot-password', payload).then((r) => r.data),
  resetPassword: (token, payload) =>
    apiClient.post(`/auth/reset-password/${token}`, payload).then((r) => r.data),
  changePassword: (payload) => apiClient.patch('/auth/change-password', payload).then((r) => r.data),
  verifyEmail: (token) => apiClient.get(`/auth/verify-email/${token}`).then((r) => r.data),
  resendVerification: () => apiClient.post('/auth/resend-verification').then((r) => r.data)
};

export const categoriesApi = {
  list: (params) => apiClient.get('/categories', { params }).then((r) => r.data),
  create: (payload) => apiClient.post('/categories', payload).then((r) => r.data),
  update: (id, payload) => apiClient.put(`/categories/${id}`, payload).then((r) => r.data),
  remove: (id) => apiClient.delete(`/categories/${id}`).then((r) => r.data)
};

export const eventsApi = {
  list: (params) => apiClient.get('/events', { params }).then((r) => r.data),
  search: (params) => apiClient.get('/events/search', { params }).then((r) => r.data),
  featured: (params) => apiClient.get('/events/featured', { params }).then((r) => r.data),
  trending: (params) => apiClient.get('/events/trending', { params }).then((r) => r.data),
  stats: () => apiClient.get('/events/stats').then((r) => r.data),
  getById: (id) => apiClient.get(`/events/${id}`).then((r) => r.data),
  similar: (id) => apiClient.get(`/events/${id}/similar`).then((r) => r.data),
  create: (payload) => {
    const isForm = payload instanceof FormData;
    return apiClient
      .post('/events', payload, isForm ? { headers: { 'Content-Type': 'multipart/form-data' } } : undefined)
      .then((r) => r.data);
  },
  update: (id, payload) => {
    const isForm = payload instanceof FormData;
    return apiClient
      .put(`/events/${id}`, payload, isForm ? { headers: { 'Content-Type': 'multipart/form-data' } } : undefined)
      .then((r) => r.data);
  },
  remove: (id) => apiClient.delete(`/events/${id}`).then((r) => r.data),
  addSeats: (id, seats) => apiClient.post(`/events/${id}/add-seats`, { seats }).then((r) => r.data),
  book: (id, payload) => apiClient.post(`/events/${id}/book`, payload).then((r) => r.data),
  reviews: (id) => apiClient.get(`/events/${id}/reviews`).then((r) => r.data),
  submitReview: (id, payload) => apiClient.post(`/events/${id}/reviews`, payload).then((r) => r.data),
  joinWaitlist: (id) => apiClient.post(`/events/${id}/waitlist`).then((r) => r.data)
};

export const bookingsApi = {
  mine: (params) => apiClient.get('/bookings/me', { params }).then((r) => r.data),
  getById: (id) => apiClient.get(`/bookings/${id}`).then((r) => r.data),
  cancel: (id, reason) => apiClient.post(`/bookings/${id}/cancel`, { reason }).then((r) => r.data)
};

export const paymentsApi = {
  createOrder: (bookingId) => apiClient.post('/payments/create-order', { bookingId }).then((r) => r.data),
  verify: (payload) => apiClient.post('/payments/verify', payload).then((r) => r.data),
  failure: (payload) => apiClient.post('/payments/failure', payload).then((r) => r.data),
  mine: (params) => apiClient.get('/payments/me', { params }).then((r) => r.data)
};

export const ticketsApi = {
  mine: () => apiClient.get('/tickets/me').then((r) => r.data),
  getById: (id) => apiClient.get(`/tickets/${id}`).then((r) => r.data),
  downloadPdf: (id) =>
    apiClient.get(`/tickets/${id}/pdf`, { responseType: 'blob' }).then((r) => r.data),
  verify: (payload) => apiClient.post('/tickets/verify', payload).then((r) => r.data)
};

export const usersApi = {
  profile: () => apiClient.get('/users/profile').then((r) => r.data),
  updateProfile: (payload) => apiClient.put('/users/profile', payload).then((r) => r.data),
  recentlyViewed: () => apiClient.get('/users/recently-viewed').then((r) => r.data),
  recordView: (eventId) => apiClient.post(`/users/recently-viewed/${eventId}`).then((r) => r.data),
  applyOrganizer: (payload) => apiClient.post('/users/organizer-application', payload).then((r) => r.data),
  myApplications: () => apiClient.get('/users/organizer-application/me').then((r) => r.data)
};

export const wishlistApi = {
  list: () => apiClient.get('/wishlist').then((r) => r.data),
  toggle: (eventId) => apiClient.post(`/wishlist/${eventId}`).then((r) => r.data),
  remove: (eventId) => apiClient.delete(`/wishlist/${eventId}`).then((r) => r.data)
};

export const notificationsApi = {
  list: (params) => apiClient.get('/notifications', { params }).then((r) => r.data),
  markRead: (id) => apiClient.patch(`/notifications/${id}/read`).then((r) => r.data),
  markAllRead: () => apiClient.patch('/notifications/read-all').then((r) => r.data)
};

export const couponsApi = {
  validate: (payload) => apiClient.post('/coupons/validate', payload).then((r) => r.data)
};

export const newsletterApi = {
  subscribe: (email) => apiClient.post('/newsletter/subscribe', { email }).then((r) => r.data)
};

export const organizerApi = {
  overview: () => apiClient.get('/organizer/overview').then((r) => r.data),
  events: (params) => apiClient.get('/organizer/events', { params }).then((r) => r.data),
  bookings: (params) => apiClient.get('/organizer/bookings', { params }).then((r) => r.data),
  attendees: (eventId) => apiClient.get(`/organizer/events/${eventId}/attendees`).then((r) => r.data),
  exportAttendeesCsv: (eventId) =>
    apiClient
      .get(`/organizer/events/${eventId}/attendees/export`, { responseType: 'blob' })
      .then((r) => r.data),
  revenueReport: () => apiClient.get('/organizer/reports/revenue').then((r) => r.data),
  coupons: () => apiClient.get('/organizer/coupons').then((r) => r.data),
  createCoupon: (payload) => apiClient.post('/organizer/coupons', payload).then((r) => r.data)
};

export const adminApi = {
  overview: () => apiClient.get('/admin/overview').then((r) => r.data),
  users: (params) => apiClient.get('/admin/users', { params }).then((r) => r.data),
  updateUserStatus: (id, status) =>
    apiClient.patch(`/admin/users/${id}/status`, { status }).then((r) => r.data),
  applications: (params) => apiClient.get('/admin/organizer-applications', { params }).then((r) => r.data),
  reviewApplication: (id, payload) =>
    apiClient.patch(`/admin/organizer-applications/${id}`, payload).then((r) => r.data),
  events: (params) => apiClient.get('/admin/events', { params }).then((r) => r.data),
  updateEventFlags: (id, payload) =>
    apiClient.patch(`/admin/events/${id}/flags`, payload).then((r) => r.data),
  bookings: (params) => apiClient.get('/admin/bookings', { params }).then((r) => r.data),
  payments: (params) => apiClient.get('/admin/payments', { params }).then((r) => r.data),
  refunds: (params) => apiClient.get('/admin/refunds', { params }).then((r) => r.data),
  processRefund: (id, payload) =>
    apiClient.patch(`/admin/refunds/${id}/process`, payload).then((r) => r.data),
  broadcast: (payload) => apiClient.post('/admin/notifications/broadcast', payload).then((r) => r.data),
  reports: (params) => apiClient.get('/admin/reports', { params }).then((r) => r.data),
  exportReportsCsv: () =>
    apiClient.get('/admin/reports?format=csv', { responseType: 'blob' }).then((r) => r.data),
  settings: () => apiClient.get('/admin/settings').then((r) => r.data),
  updateSettings: (payload) => apiClient.put('/admin/settings', payload).then((r) => r.data),
  auditLogs: (params) => apiClient.get('/admin/audit-logs', { params }).then((r) => r.data)
};
