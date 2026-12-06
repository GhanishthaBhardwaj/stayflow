import client from './client';

export const getPublicStats = () => client.get('/stats');
