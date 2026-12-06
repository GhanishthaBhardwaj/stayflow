const Booking = require('../models/Booking');
const Review = require('../models/Review');
const bookingService = require('../services/bookingService');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const Package = require('../models/Package');
const { getPaging, pagination } = require('../utils/paginate');
const { revenueByMonth, statusCounts } = require('../utils/analytics');

const populate = (query) =>
  query
    .populate({ path: 'package', select: 'title type imageUrls priceUnit destination freeCancellation', populate: { path: 'destination', select: 'name slug state' } })
    .populate('traveller', 'name email phone')
    .populate('provider', 'name');

const markReviewed = async (bookings) => {
  const reviewed = new Set((await Review.find({ booking: { $in: bookings.map((b) => b._id) } }).distinct('booking')).map(String));
  return bookings.map((b) => ({ ...b.toJSON(), reviewed: reviewed.has(String(b._id)) }));
};

const listFor = (field) =>
  asyncHandler(async (req, res) => {
    const paging = getPaging(req.query, 10);
    const filter = { [field]: req.user._id };
    if (req.query.status) filter.status = req.query.status;

    const total = await Booking.countDocuments(filter);
    const bookings = await populate(Booking.find(filter).sort({ createdAt: -1 }).skip(paging.skip).limit(paging.limit));
    res.json({ success: true, message: 'Bookings fetched', data: { bookings: await markReviewed(bookings), pagination: pagination(paging, total) } });
  });

const mine = listFor('traveller');

const forProvider = asyncHandler(async (req, res) => {
  const paging = getPaging(req.query, 10);
  const filter = { provider: req.user._id };
  if (req.query.status) filter.status = req.query.status;

  const total = await Booking.countDocuments(filter);
  const bookings = await populate(Booking.find(filter).sort({ createdAt: -1 }).skip(paging.skip).limit(paging.limit));

  const [earned] = await Booking.aggregate([
    { $match: { provider: req.user._id, paymentStatus: 'paid', status: { $in: ['confirmed', 'completed'] } } },
    { $group: { _id: null, amount: { $sum: '$totalAmount' } } },
  ]);
  const summary = {
    total: await Booking.countDocuments({ provider: req.user._id }),
    pending: await Booking.countDocuments({ provider: req.user._id, status: 'pending', paymentStatus: 'paid' }),
    earnings: earned ? earned.amount : 0,
  };
  res.json({ success: true, message: 'Bookings fetched', data: { bookings, summary, pagination: pagination(paging, total) } });
});

const providerStats = asyncHandler(async (req, res) => {
  const match = { provider: req.user._id };
  const now = new Date();
  const monthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  const monthEnd = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1));
  const daysInMonth = (monthEnd - monthStart) / 86400000;

  const [months, byStatus, stays, thisMonth, all] = await Promise.all([
    revenueByMonth(match),
    statusCounts(match),
    Package.countDocuments({ provider: req.user._id, type: 'stay', status: 'published' }),
    Booking.find({ ...match, status: { $in: ['confirmed', 'completed'] }, startDate: { $lt: monthEnd }, endDate: { $gt: monthStart } }),
    Booking.find({ ...match, paymentStatus: { $in: ['paid', 'refunded'] } }, 'totalAmount status paymentStatus'),
  ]);

  const nights = thisMonth.reduce((sum, b) => {
    const from = Math.max(b.startDate, monthStart);
    const to = Math.min(b.endDate, monthEnd);
    return sum + Math.max(0, Math.round((to - from) / 86400000));
  }, 0);
  const paid = all.filter((b) => b.paymentStatus === 'paid');
  const total = byStatus.reduce((sum, s) => sum + s.count, 0);
  const cancelled = byStatus.filter((s) => ['cancelled', 'rejected'].includes(s.status)).reduce((sum, s) => sum + s.count, 0);
  const current = months.find((m) => m.current);

  res.json({
    success: true,
    message: 'Stats fetched',
    data: {
      revenueThisMonth: current.revenue,
      occupancy: stays ? Math.min(100, Math.round((nights / (stays * daysInMonth)) * 100)) : 0,
      averageBooking: paid.length ? Math.round(paid.reduce((sum, b) => sum + b.totalAmount, 0) / paid.length) : 0,
      cancellationRate: total ? Math.round((cancelled / total) * 1000) / 10 : 0,
      revenueByMonth: months,
      bookingsByStatus: byStatus,
    },
  });
});

const findBooking = async (id) => {
  const booking = await Booking.findById(id);
  if (!booking) throw new ApiError(404, 'Booking not found');
  return booking;
};

const getOne = asyncHandler(async (req, res) => {
  const found = await findBooking(req.params.id);
  const { user } = req;
  const allowed = user.role === 'admin' || found.traveller.equals(user._id) || found.provider.equals(user._id);
  if (!allowed) throw new ApiError(403, 'Not your booking');

  const booking = await populate(Booking.findById(found._id)).populate('statusHistory.by', 'name role');
  const [withReview] = await markReviewed([booking]);
  res.json({ success: true, message: 'Booking fetched', data: { booking: withReview } });
});

const create = asyncHandler(async (req, res) => {
  const booking = await bookingService.createBooking(req.user, req.body);
  res.status(201).json({ success: true, message: 'Booking created', data: { booking } });
});

const updateStatus = asyncHandler(async (req, res) => {
  const booking = await findBooking(req.params.id);
  if (!booking.provider.equals(req.user._id) && req.user.role !== 'admin') {
    throw new ApiError(403, 'Not a booking for your package');
  }
  await bookingService.changeStatus(booking, req.user, req.body);
  res.json({ success: true, message: `Booking ${booking.status}`, data: { booking } });
});

const cancel = asyncHandler(async (req, res) => {
  const booking = await findBooking(req.params.id);
  if (!booking.traveller.equals(req.user._id)) throw new ApiError(403, 'Not your booking');
  await bookingService.cancelBooking(booking, req.user, req.body.reason);
  res.json({ success: true, message: 'Booking cancelled', data: { booking } });
});

module.exports = { providerStats, mine, forProvider, getOne, create, updateStatus, cancel };
