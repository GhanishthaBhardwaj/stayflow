import client from './client';

export const listDestinations = (params) => client.get('/destinations', { params });
export const getDestination = (slug) => client.get(`/destinations/${slug}`);
export const createDestination = (data) => client.post('/destinations', data);
export const updateDestination = (id, data) => client.put(`/destinations/${id}`, data);
export const deleteDestination = (id) => client.delete(`/destinations/${id}`);
export const getWeather = (slug) => client.get(`/destinations/${slug}/weather`);
