import client from './client';

export const createReview = (data) => client.post('/reviews', data);
export const deleteReview = (id) => client.delete(`/reviews/${id}`);
