const crypto = require('crypto');
const env = require('../config/env');
const ApiError = require('../utils/ApiError');

const isMock = () => env.paymentMode === 'mock' || !env.razorpay.keyId || !env.razorpay.keySecret;

const requireKeys = () => {
  if (!env.razorpay.keyId || !env.razorpay.keySecret) {
    throw new ApiError(503, 'Payments are not set up yet');
  }
};

const createOrder = async (booking) => {
  if (isMock()) return { mode: 'mock', orderId: `mock_${booking.bookingRef}`, amount: Math.round(booking.totalAmount * 100), currency: 'INR' };
  requireKeys();
  const auth = Buffer.from(`${env.razorpay.keyId}:${env.razorpay.keySecret}`).toString('base64');

  const response = await fetch(`${env.razorpay.baseUrl}/orders`, {
    method: 'POST',
    headers: { Authorization: `Basic ${auth}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      amount: Math.round(booking.totalAmount * 100),
      currency: 'INR',
      receipt: booking.bookingRef,
    }),
  }).catch(() => null);

  if (!response || !response.ok) throw new ApiError(502, 'Could not create the payment order. Please try again');
  const order = await response.json();
  return { mode: 'razorpay', orderId: order.id, amount: order.amount, currency: order.currency, keyId: env.razorpay.keyId };
};

const isValidSignature = (orderId, paymentId, signature) => {
  requireKeys();
  const expected = crypto.createHmac('sha256', env.razorpay.keySecret).update(`${orderId}|${paymentId}`).digest('hex');
  const given = Buffer.from(String(signature));
  const wanted = Buffer.from(expected);
  return given.length === wanted.length && crypto.timingSafeEqual(given, wanted);
};

module.exports = { createOrder, isValidSignature, isMock };
