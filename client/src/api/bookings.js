import client from './client';

export const createBooking = (data) => client.post('/bookings', data);
export const myBookings = (params) => client.get('/bookings/mine', { params });
export const providerBookings = (params) => client.get('/bookings/provider', { params });
export const getBooking = (id) => client.get(`/bookings/${id}`);
export const updateBookingStatus = (id, data) => client.patch(`/bookings/${id}/status`, data);
export const cancelBooking = (id, reason) => client.patch(`/bookings/${id}/cancel`, { reason });
export const providerStats = () => client.get('/bookings/provider/stats');
