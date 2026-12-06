const User = require('../models/User');
const Package = require('../models/Package');
const Booking = require('../models/Booking');
const Review = require('../models/Review');
const Destination = require('../models/Destination');
const reviewService = require('../services/reviewService');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { getPaging, pagination, escapeRegex } = require('../utils/paginate');
const { revenueByMonth, statusCounts } = require('../utils/analytics');

const countBy = async (Model, field, values) => {
  const entries = await Promise.all(values.map(async (value) => [value, await Model.countDocuments({ [field]: value })]));
  return Object.fromEntries(entries);
};

const stats = asyncHandler(async (req, res) => {
  const [users, packages, bookings, totalUsers, totalPackages, totalBookings, reviews, destinations, monthly, byStatus] = await Promise.all([
    countBy(User, 'role', ['traveller', 'provider', 'admin']),
    countBy(Package, 'status', ['draft', 'published', 'paused']),
    countBy(Booking, 'status', ['pending', 'confirmed', 'rejected', 'cancelled', 'completed']),
    User.countDocuments(),
    Package.countDocuments(),
    Booking.countDocuments(),
    Review.countDocuments(),
    Destination.countDocuments(),
    revenueByMonth(),
    statusCounts(),
  ]);
  res.json({
    success: true,
    message: 'Stats fetched',
    data: { users: { total: totalUsers, ...users }, packages: { total: totalPackages, ...packages }, bookings: { total: totalBookings, ...bookings }, reviews, destinations, revenueByMonth: monthly, bookingsByStatus: byStatus },
  });
});

const listUsers = asyncHandler(async (req, res) => {
  const paging = getPaging(req.query, 10);
  const filter = {};
  if (req.query.role) filter.role = req.query.role;
  if (req.query.search) {
    const regex = new RegExp(escapeRegex(req.query.search), 'i');
    filter.$or = [{ name: regex }, { email: regex }];
  }
  const total = await User.countDocuments(filter);
  const users = await User.find(filter).sort({ createdAt: -1 }).skip(paging.skip).limit(paging.limit);
  res.json({ success: true, message: 'Users fetched', data: { users, pagination: pagination(paging, total) } });
});

const setUserStatus = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) throw new ApiError(404, 'User not found');
  if (user._id.equals(req.user._id)) throw new ApiError(400, 'You cannot deactivate your own account');
  user.isActive = req.body.isActive;
  await user.save();
  res.json({ success: true, message: user.isActive ? 'User activated' : 'User deactivated', data: { user } });
});

const listBookings = asyncHandler(async (req, res) => {
  const paging = getPaging(req.query, 10);
  const filter = {};
  if (req.query.status) filter.status = req.query.status;
  if (req.query.search) {
    const regex = new RegExp(escapeRegex(req.query.search), 'i');
    const people = await User.find({ name: regex }).distinct('_id');
    const packages = await Package.find({ title: regex }).distinct('_id');
    filter.$or = [{ bookingRef: regex }, { traveller: { $in: people } }, { package: { $in: packages } }];
  }
  const total = await Booking.countDocuments(filter);
  const bookings = await Booking.find(filter)
    .sort({ createdAt: -1 })
    .skip(paging.skip)
    .limit(paging.limit)
    .populate('package', 'title type')
    .populate('traveller', 'name email')
    .populate('provider', 'name');
  res.json({ success: true, message: 'Bookings fetched', data: { bookings, pagination: pagination(paging, total) } });
});

const listReviews = asyncHandler(async (req, res) => {
  const paging = getPaging(req.query, 10);
  const filter = {};
  if (req.query.search) {
    const regex = new RegExp(escapeRegex(req.query.search), 'i');
    const packages = await Package.find({ title: regex }).distinct('_id');
    filter.$or = [{ comment: regex }, { package: { $in: packages } }];
  }
  const total = await Review.countDocuments(filter);
  const reviews = await Review.find(filter)
    .sort({ createdAt: -1 })
    .skip(paging.skip)
    .limit(paging.limit)
    .populate('user', 'name')
    .populate('package', 'title');
  res.json({ success: true, message: 'Reviews fetched', data: { reviews, pagination: pagination(paging, total) } });
});

const hideReview = asyncHandler(async (req, res) => {
  const review = await Review.findById(req.params.id);
  if (!review) throw new ApiError(404, 'Review not found');
  await reviewService.setHidden(review, req.body.isHidden);
  res.json({ success: true, message: review.isHidden ? 'Review hidden' : 'Review visible again', data: { review } });
});

module.exports = { stats, listUsers, setUserStatus, listBookings, listReviews, hideReview };
