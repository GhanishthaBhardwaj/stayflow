const Booking = require('../models/Booking');
const bookingService = require('../services/bookingService');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { getPaging, pagination } = require('../utils/paginate');

const populate = (query) =>
  query
    .populate({ path: 'package', select: 'title type imageUrls priceUnit destination', populate: { path: 'destination', select: 'name slug state' } })
    .populate('traveller', 'name email phone')
    .populate('provider', 'name');

const listFor = (field) =>
  asyncHandler(async (req, res) => {
    const paging = getPaging(req.query, 10);
    const filter = { [field]: req.user._id };
    if (req.query.status) filter.status = req.query.status;

    const total = await Booking.countDocuments(filter);
    const bookings = await populate(Booking.find(filter).sort({ createdAt: -1 }).skip(paging.skip).limit(paging.limit));
    res.json({ success: true, message: 'Bookings fetched', data: { bookings, pagination: pagination(paging, total) } });
  });

const mine = listFor('traveller');
const forProvider = listFor('provider');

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
  res.json({ success: true, message: 'Booking fetched', data: { booking } });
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

module.exports = { mine, forProvider, getOne, create, updateStatus, cancel };
