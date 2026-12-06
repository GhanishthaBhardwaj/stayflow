const crypto = require('crypto');
const Booking = require('../models/Booking');
const Package = require('../models/Package');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');

const DAY = 86400000;
const ACTIVE = ['pending', 'confirmed'];

const startOfToday = () => {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
};

const nightsBetween = (start, end) => Math.round((end - start) / DAY);

const makeBookingRef = async () => {
  for (let i = 0; i < 5; i += 1) {
    const ref = `SF-${new Date().getFullYear()}-${String(crypto.randomInt(0, 1000000)).padStart(6, '0')}`;
    if (!(await Booking.exists({ bookingRef: ref }))) return ref;
  }
  throw new ApiError(500, 'Could not create a booking reference');
};

const overlapFilter = (pkg, start, end) =>
  pkg.type === 'stay'
    ? { startDate: { $lt: end }, endDate: { $gt: start } }
    : { startDate: { $lte: end }, endDate: { $gte: start } };

const checkDates = (pkg, startDate, endDate) => {
  if (startDate < startOfToday()) throw new ApiError(400, 'Start date cannot be in the past');
  if (pkg.type === 'stay') {
    if (endDate <= startDate) throw new ApiError(400, 'End date must be after start date');
    return;
  }
  const expectedEnd = new Date(startDate.getTime() + (pkg.durationDays - 1) * DAY);
  if (endDate.getTime() !== expectedEnd.getTime()) {
    throw new ApiError(400, 'End date must match the duration of this package');
  }
};

const priceFor = (pkg, startDate, endDate, guests) =>
  pkg.type === 'stay' ? pkg.price * nightsBetween(startDate, endDate) : pkg.price * guests;

const guestsTaken = async (pkg, startDate, endDate) => {
  const overlap = { package: pkg._id, status: { $in: ACTIVE }, ...overlapFilter(pkg, startDate, endDate) };
  const [taken] = await Booking.aggregate([{ $match: overlap }, { $group: { _id: null, guests: { $sum: '$guests' } } }]);
  return taken ? taken.guests : 0;
};

const checkAvailability = async (pkg, { startDate, endDate, guests }) => {
  try {
    checkDates(pkg, startDate, endDate);
  } catch (err) {
    return { available: false, message: err.message };
  }
  if (guests > pkg.capacity) return { available: false, message: `This package takes at most ${pkg.capacity} guests` };
  if ((await guestsTaken(pkg, startDate, endDate)) + guests > pkg.capacity) {
    return { available: false, message: 'Selected dates are not available' };
  }
  return { available: true, message: 'Available for your dates' };
};

const createBooking = async (user, { package: packageId, startDate, endDate, guests, specialRequests }) => {
  const pkg = await Package.findById(packageId);
  if (!pkg) throw new ApiError(404, 'Package not found');

  const provider = await User.findById(pkg.provider);
  if (pkg.status !== 'published' || !provider || !provider.isActive) {
    throw new ApiError(400, 'This package is not open for booking');
  }
  if (pkg.provider.equals(user._id)) throw new ApiError(403, 'You cannot book your own package');

  checkDates(pkg, startDate, endDate);
  if (guests > pkg.capacity) throw new ApiError(400, `This package takes at most ${pkg.capacity} guests`);

  const overlap = { package: pkg._id, status: { $in: ACTIVE }, ...overlapFilter(pkg, startDate, endDate) };

  if (await Booking.exists({ ...overlap, traveller: user._id })) {
    throw new ApiError(409, 'You already have a booking for these dates');
  }

  if ((await guestsTaken(pkg, startDate, endDate)) + guests > pkg.capacity) {
    throw new ApiError(409, 'Selected dates are not available');
  }

  return Booking.create({
    bookingRef: await makeBookingRef(),
    startDate,
    endDate,
    guests,
    specialRequests,
    unitPrice: pkg.price,
    totalAmount: priceFor(pkg, startDate, endDate, guests),
    traveller: user._id,
    package: pkg._id,
    provider: pkg.provider,
    statusHistory: [{ status: 'pending', by: user._id }],
  });
};

const setStatus = (booking, status, userId) => {
  booking.status = status;
  booking.statusHistory.push({ status, by: userId });
};

const refundIfPaid = (booking) => {
  if (booking.paymentStatus === 'paid') booking.paymentStatus = 'refunded';
};

const changeStatus = async (booking, user, { status, reason }) => {
  const allowed = {
    confirmed: booking.status === 'pending',
    rejected: booking.status === 'pending',
    completed: booking.status === 'confirmed',
  };
  if (!allowed[status]) throw new ApiError(400, 'Invalid status change');

  if (status === 'confirmed' && booking.paymentStatus !== 'paid') {
    throw new ApiError(400, 'The traveller has not paid yet');
  }
  if (status === 'rejected') {
    if (!reason) throw new ApiError(400, 'A reason is required to reject a booking');
    booking.cancelReason = reason;
    refundIfPaid(booking);
  }
  if (status === 'completed' && startOfToday() <= booking.endDate) {
    throw new ApiError(400, 'A booking can be completed only after its end date');
  }

  setStatus(booking, status, user._id);
  await booking.save();
  return booking;
};

const cancelBooking = async (booking, user, reason) => {
  if (!ACTIVE.includes(booking.status)) throw new ApiError(400, 'Invalid status change');
  if (startOfToday() >= booking.startDate) {
    throw new ApiError(400, 'A booking can be cancelled only before its start date');
  }
  if (reason) booking.cancelReason = reason;
  refundIfPaid(booking);
  setStatus(booking, 'cancelled', user._id);
  await booking.save();
  return booking;
};

module.exports = { createBooking, changeStatus, cancelBooking, checkAvailability };
