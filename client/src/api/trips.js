import client from './client';

export const listTrips = (params) => client.get('/trips', { params });
export const getTrip = (id) => client.get(`/trips/${id}`);
export const createTrip = (data) => client.post('/trips', data);
export const updateTrip = (id, data) => client.put(`/trips/${id}`, data);
export const deleteTrip = (id) => client.delete(`/trips/${id}`);
export const addItem = (id, data) => client.post(`/trips/${id}/items`, data);
export const updateItem = (id, itemId, data) => client.put(`/trips/${id}/items/${itemId}`, data);
export const deleteItem = (id, itemId) => client.delete(`/trips/${id}/items/${itemId}`);
export const moveItem = (id, itemId, direction) => client.patch(`/trips/${id}/items/${itemId}/move`, { direction });
