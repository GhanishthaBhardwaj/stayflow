import client from './client';

export const listPackages = (params) => client.get('/packages', { params });
export const myPackages = (params) => client.get('/packages/mine', { params });
export const getPackage = (id) => client.get(`/packages/${id}`);
export const createPackage = (data) => client.post('/packages', data);
export const updatePackage = (id, data) => client.put(`/packages/${id}`, data);
export const deletePackage = (id) => client.delete(`/packages/${id}`);
export const setPackageStatus = (id, status) => client.patch(`/packages/${id}/status`, { status });
export const checkAvailability = (id, params) => client.get(`/packages/${id}/availability`, { params });
export const getQuote = (id, params) => client.get(`/packages/${id}/quote`, { params });
export const getBookedDates = (id, month) => client.get(`/packages/${id}/booked-dates`, { params: { month } });
export const recommendedPackages = () => client.get('/packages/recommended');
