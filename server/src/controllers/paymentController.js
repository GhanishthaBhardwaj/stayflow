const Booking = require('../models/Booking');
const paymentService = require('../services/paymentService');
const bookingService = require('../services/bookingService');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

const findOwnBooking = async (req) => {
  const booking = await Booking.findById(req.body.bookingId);
  if (!booking) throw new ApiError(404, 'Booking not found');
  if (!booking.traveller.equals(req.user._id)) throw new ApiError(403, 'Not your booking');
  return booking;
};

const createOrder = asyncHandler(async (req, res) => {
  const booking = await findOwnBooking(req);
  if (booking.status !== 'pending') throw new ApiError(400, 'This booking can no longer be paid');
  if (booking.paymentStatus === 'paid') throw new ApiError(409, 'This booking is already paid');

  const order = await paymentService.createOrder(booking);
  booking.razorpayOrderId = order.orderId;
  await booking.save();
  res.json({ success: true, message: 'Order created', data: { order } });
});

const verify = asyncHandler(async (req, res) => {
  const booking = await findOwnBooking(req);
  if (booking.paymentStatus === 'paid') throw new ApiError(409, 'This booking is already paid');
  if (booking.status !== 'pending') throw new ApiError(400, 'This booking can no longer be paid');

  const { failed, mock, razorpay_order_id: orderId, razorpay_payment_id: paymentId, razorpay_signature: signature } = req.body;

  if (failed) {
    booking.paymentStatus = 'failed';
    await booking.save();
    return res.json({ success: true, message: 'Payment marked as failed. You can try again', data: { booking } });
  }

  if (mock) {
    if (!paymentService.isMock()) throw new ApiError(400, 'Payment could not be verified');
    booking.paymentStatus = 'paid';
    booking.razorpayPaymentId = `mock_pay_${booking.bookingRef}`;
    await booking.save();
    await bookingService.autoConfirm(booking);
    return res.json({ success: true, message: 'Payment received', data: { booking } });
  }

  const valid = orderId === booking.razorpayOrderId && paymentService.isValidSignature(orderId, paymentId, signature);
  if (!valid) {
    booking.paymentStatus = 'failed';
    await booking.save();
    throw new ApiError(400, 'Payment could not be verified');
  }

  booking.paymentStatus = 'paid';
  booking.razorpayPaymentId = paymentId;
  await booking.save();
  await bookingService.autoConfirm(booking);
  res.json({ success: true, message: 'Payment received', data: { booking } });
});

const mode = asyncHandler(async (req, res) => {
  res.json({ success: true, message: 'Payment mode', data: { mode: paymentService.isMock() ? 'mock' : 'razorpay' } });
});

module.exports = { createOrder, verify, mode };
