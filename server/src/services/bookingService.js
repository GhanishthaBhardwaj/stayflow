const crypto = require('crypto');
const Booking = require('../models/Booking');
const Package = require('../models/Package');
const User = require('../models/User');
const Coupon = require('../models/Coupon');
const Slot = require('../models/Slot');
const sendEmail = require('../utils/sendEmail');
const ApiError = require('../utils/ApiError');
const { priceBreakdown } = require('../utils/pricing');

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

const findCoupon = async (code) => {
  if (!code) return null;
  const coupon = await Coupon.findOne({ code: String(code).trim().toUpperCase(), isActive: true });
  if (!coupon) throw new ApiError(400, 'This coupon code is not valid');
  return coupon;
};

const quoteFor = async (pkg, { startDate, endDate, guests, couponCode }) => {
  const coupon = await findCoupon(couponCode);
  const base = priceFor(pkg, startDate, endDate, guests);
  const cleaningFee = pkg.type === 'stay' ? pkg.cleaningFee || 0 : 0;
  return {
    ...priceBreakdown({ base, cleaningFee, coupon }),
    unitPrice: pkg.price,
    units: pkg.type === 'stay' ? nightsBetween(startDate, endDate) : guests,
    priceUnit: pkg.priceUnit,
  };
};

const bookedDates = async (pkg, year, month) => {
  const first = new Date(Date.UTC(year, month - 1, 1));
  const last = new Date(Date.UTC(year, month, 0));
  const bookings = await Booking.find({ package: pkg._id, status: { $in: ACTIVE }, ...overlapFilter(pkg, first, new Date(last.getTime() + DAY)) });
  const taken = {};
  bookings.forEach((b) => {
    const lastNight = pkg.type === 'stay' ? b.endDate.getTime() - DAY : b.endDate.getTime();
    for (let t = b.startDate.getTime(); t <= lastNight; t += DAY) {
      const key = new Date(t).toISOString().slice(0, 10);
      taken[key] = (taken[key] || 0) + b.guests;
    }
  });
  return Object.keys(taken).filter((d) => taken[d] >= pkg.capacity && d >= first.toISOString().slice(0, 10) && d <= last.toISOString().slice(0, 10)).sort();
};

const guestsTaken = async (pkg, startDate, endDate) => {
  const overlap = { package: pkg._id, status: { $in: ACTIVE }, ...overlapFilter(pkg, startDate, endDate) };
  const [taken] = await Booking.aggregate([{ $match: overlap }, { $group: { _id: null, guests: { $sum: '$guests' } } }]);
  return taken ? taken.guests : 0;
};

const slotDays = (pkg, startDate, endDate) => {
  const days = [];
  const last = pkg.type === 'stay' ? endDate.getTime() - DAY : endDate.getTime();
  for (let t = startDate.getTime(); t <= last; t += DAY) days.push(new Date(t).toISOString().slice(0, 10));
  return days;
};

const releaseSlots = async (packageId, days, guests) => {
  await Promise.all(days.map((day) => Slot.updateOne({ package: packageId, day, guests: { $gte: guests } }, { $inc: { guests: -guests } })));
};

const reserveSlots = async (pkg, days, guests) => {
  const done = [];
  try {
    for (const day of days) {
      try {
        await Slot.updateOne({ package: pkg._id, day, guests: { $lte: pkg.capacity - guests } }, { $inc: { guests } }, { upsert: true });
        done.push(day);
      } catch (err) {
        if (err.code === 11000) throw new ApiError(409, 'Selected dates are not available');
        throw err;
      }
    }
  } catch (err) {
    await releaseSlots(pkg._id, done, guests);
    throw err;
  }
};

const releaseBooking = async (booking) => {
  if (!booking.slotsHeld) return;
  const pkg = await Package.findById(booking.package, 'type');
  if (pkg) await releaseSlots(pkg._id, slotDays(pkg, booking.startDate, booking.endDate), booking.guests);
  booking.slotsHeld = false;
};

const notifyConfirmed = async (booking) => {
  const [traveller, pkg] = await Promise.all([User.findById(booking.traveller, 'name email'), Package.findById(booking.package, 'title')]);
  if (!traveller) return;
  await sendEmail({
    to: traveller.email,
    subject: `Booking ${booking.bookingRef} confirmed`,
    text: `Hi ${traveller.name},

Your booking ${booking.bookingRef} for ${pkg ? pkg.title : 'your package'} is confirmed.
Dates: ${booking.startDate.toISOString().slice(0, 10)} to ${booking.endDate.toISOString().slice(0, 10)}
Guests: ${booking.guests}
Total: Rs ${booking.totalAmount}

StayFlow`,
  }).catch(() => null);
};

const autoConfirm = async (booking) => {
  if (booking.status !== 'pending' || booking.paymentStatus !== 'paid') return booking;
  const pkg = await Package.findById(booking.package, 'instantBooking');
  if (!pkg || !pkg.instantBooking) return booking;
  booking.status = 'confirmed';
  booking.statusHistory.push({ status: 'confirmed', bySystem: true });
  await booking.save();
  await notifyConfirmed(booking);
  return booking;
};

const unavailablePackageIds = async (startDate, endDate, guests) => {
  const bookings = await Booking.find(
    { status: { $in: ACTIVE }, startDate: { $lte: endDate }, endDate: { $gte: startDate } },
    'package guests startDate endDate'
  ).populate('package', 'type capacity');
  const taken = {};
  bookings.forEach((b) => {
    if (!b.package) return;
    const clash = b.package.type === 'stay' ? b.startDate < endDate && b.endDate > startDate : true;
    if (clash) taken[b.package._id] = { capacity: b.package.capacity, guests: (taken[b.package._id]?.guests || 0) + b.guests };
  });
  return Object.keys(taken).filter((id) => taken[id].guests + guests > taken[id].capacity);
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

const createBooking = async (user, { package: packageId, startDate, endDate, guests, specialRequests, couponCode }) => {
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

  const { unitPrice, units, priceUnit, ...price } = await quoteFor(pkg, { startDate, endDate, guests, couponCode });

  const days = slotDays(pkg, startDate, endDate);
  await reserveSlots(pkg, days, guests);

  try {
    return await Booking.create({
      bookingRef: await makeBookingRef(),
      startDate,
      endDate,
      guests,
      specialRequests,
      unitPrice: pkg.price,
      ...price,
      traveller: user._id,
      package: pkg._id,
      provider: pkg.provider,
      statusHistory: [{ status: 'pending', by: user._id }],
      slotsHeld: true,
    });
  } catch (err) {
    await releaseSlots(pkg._id, days, guests);
    throw err;
  }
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
    await releaseBooking(booking);
  }
  if (status === 'completed' && startOfToday() <= booking.endDate) {
    throw new ApiError(400, 'A booking can be completed only after its end date');
  }

  setStatus(booking, status, user._id);
  await booking.save();
  if (status === 'confirmed') await notifyConfirmed(booking);
  return booking;
};

const cancelBooking = async (booking, user, reason) => {
  const pkg = await Package.findById(booking.package, 'freeCancellation');
  if (!ACTIVE.includes(booking.status)) throw new ApiError(400, 'Invalid status change');
  if (startOfToday() >= booking.startDate) {
    throw new ApiError(400, 'A booking can be cancelled only before its start date');
  }
  if (reason) booking.cancelReason = reason;
  if (pkg && pkg.freeCancellation) refundIfPaid(booking);
  await releaseBooking(booking);
  setStatus(booking, 'cancelled', user._id);
  await booking.save();
  return booking;
};

module.exports = { createBooking, changeStatus, cancelBooking, checkAvailability, quoteFor, bookedDates, autoConfirm, unavailablePackageIds };
