import client from './client';

export const getStats = () => client.get('/admin/stats');
export const listUsers = (params) => client.get('/admin/users', { params });
export const setUserActive = (id, isActive) => client.patch(`/admin/users/${id}/status`, { isActive });
export const listAllBookings = (params) => client.get('/admin/bookings', { params });
export const listAllReviews = (params) => client.get('/admin/reviews', { params });
export const setReviewHidden = (id, isHidden) => client.patch(`/admin/reviews/${id}/hide`, { isHidden });
