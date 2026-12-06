import client from './client';

export const createOrder = (bookingId) => client.post('/payments/order', { bookingId });
export const verifyPayment = (data) => client.post('/payments/verify', data);
export const getPaymentMode = () => client.get('/payments/mode');
