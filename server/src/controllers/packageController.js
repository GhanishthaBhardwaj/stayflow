const mongoose = require('mongoose');
const Package = require('../models/Package');
const Booking = require('../models/Booking');
const Review = require('../models/Review');
const Destination = require('../models/Destination');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const bookingService = require('../services/bookingService');
const { getPaging, pagination, escapeRegex } = require('../utils/paginate');

const sorts = {
  recommended: { avgRating: -1, reviewCount: -1, createdAt: -1 },
  price_asc: { price: 1 },
  price_desc: { price: -1 },
  rating: { avgRating: -1 },
  newest: { createdAt: -1 },
};

const publicFilter = async () => {
  const inactiveProviders = await User.find({ isActive: false }).distinct('_id');
  return { status: 'published', provider: { $nin: inactiveProviders } };
};

const populateList = (query) => query.populate('destination', 'name slug state').populate('provider', 'name');

const findOwned = async (req) => {
  const pkg = await Package.findById(req.params.id);
  if (!pkg) throw new ApiError(404, 'Package not found');
  if (!pkg.provider.equals(req.user._id) && req.user.role !== 'admin') {
    throw new ApiError(403, 'Not your package');
  }
  return pkg;
};

const checkDestination = async (id) => {
  if (!mongoose.isValidObjectId(id) || !(await Destination.exists({ _id: id }))) {
    throw new ApiError(400, 'Destination not found');
  }
};

const priceUnitFor = (type) => (type === 'stay' ? 'per night' : 'per person');

const list = asyncHandler(async (req, res) => {
  const paging = getPaging(req.query);
  const { search, sort, type, destination, minPrice, maxPrice, status, guests, minRating } = req.query;
  const isAdmin = req.user && req.user.role === 'admin';

  const filter = isAdmin && status ? (status === 'all' ? {} : { status }) : await publicFilter();

  if (type) filter.type = type;
  if (destination) {
    if (mongoose.isValidObjectId(destination)) {
      filter.destination = destination;
    } else {
      const found = await Destination.findOne({ slug: destination });
      filter.destination = found ? found._id : null;
    }
  }
  if (minPrice || maxPrice) {
    filter.price = {};
    if (minPrice) filter.price.$gte = Number(minPrice);
    if (maxPrice) filter.price.$lte = Number(maxPrice);
  }
  if (guests) filter.capacity = { $gte: Number(guests) };
  if (req.query.startDate || req.query.endDate) {
    const startDate = new Date(req.query.startDate);
    const endDate = new Date(req.query.endDate || req.query.startDate);
    if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime()) || endDate < startDate) throw new ApiError(400, 'Pick a valid start and end date');
    filter._id = { $nin: await bookingService.unavailablePackageIds(startDate, endDate, Number(guests) || 1) };
  }
  if (minRating) filter.avgRating = { $gte: Number(minRating) };
  if (req.query.amenities) filter.amenities = { $all: String(req.query.amenities).split(',').map((a) => new RegExp(`^${escapeRegex(a.trim())}$`, 'i')) };
  if (req.query.instantBooking === 'true') filter.instantBooking = true;
  if (req.query.freeCancellation === 'true') filter.freeCancellation = true;
  if (search) {
    const regex = new RegExp(escapeRegex(search), 'i');
    const matched = await Destination.find({ $or: [{ name: regex }, { state: regex }] }).distinct('_id');
    filter.$or = [{ title: regex }, { description: regex }, { destination: { $in: matched } }];
  }

  const total = await Package.countDocuments(filter);
  const packages = await populateList(
    Package.find(filter).sort(sorts[sort] || sorts.recommended).skip(paging.skip).limit(paging.limit)
  );

  res.json({ success: true, message: 'Packages fetched', data: { packages, pagination: pagination(paging, total) } });
});

const mine = asyncHandler(async (req, res) => {
  const paging = getPaging(req.query);
  const filter = { provider: req.user._id };
  if (req.query.status) filter.status = req.query.status;

  const total = await Package.countDocuments(filter);
  const packages = await populateList(Package.find(filter).sort({ createdAt: -1 }).skip(paging.skip).limit(paging.limit));

  res.json({ success: true, message: 'Your packages', data: { packages, pagination: pagination(paging, total) } });
});

const getOne = asyncHandler(async (req, res) => {
  const pkg = await Package.findById(req.params.id)
    .populate('destination', 'name slug state bestTimeToVisit location')
    .populate('provider', 'name isActive');
  if (!pkg) throw new ApiError(404, 'Package not found');

  const canSeeAll = req.user && (req.user.role === 'admin' || pkg.provider._id.equals(req.user._id));
  if (!canSeeAll && (pkg.status !== 'published' || !pkg.provider.isActive)) {
    throw new ApiError(404, 'Package not found');
  }

  const reviews = await Review.find({ package: pkg._id, isHidden: false }).sort({ createdAt: -1 }).populate('user', 'name');

  res.json({ success: true, message: 'Package fetched', data: { package: pkg, reviews } });
});

const availability = asyncHandler(async (req, res) => {
  const startDate = new Date(req.query.startDate);
  const endDate = new Date(req.query.endDate);
  const guests = Number(req.query.guests);
  if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime()) || !Number.isInteger(guests) || guests < 1) {
    throw new ApiError(400, 'Start date, end date and guests are required');
  }

  const pkg = await Package.findById(req.params.id);
  if (!pkg) throw new ApiError(404, 'Package not found');
  const provider = await User.findById(pkg.provider);
  if (pkg.status !== 'published' || !provider || !provider.isActive) throw new ApiError(404, 'Package not found');

  const result = await bookingService.checkAvailability(pkg, { startDate, endDate, guests });
  res.json({ success: true, message: result.message, data: result });
});

const findPublished = async (id) => {
  const pkg = await Package.findById(id);
  if (!pkg) throw new ApiError(404, 'Package not found');
  const provider = await User.findById(pkg.provider);
  if (pkg.status !== 'published' || !provider || !provider.isActive) throw new ApiError(404, 'Package not found');
  return pkg;
};

const quote = asyncHandler(async (req, res) => {
  const startDate = new Date(req.query.startDate);
  const endDate = new Date(req.query.endDate);
  const guests = Number(req.query.guests);
  if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime()) || !Number.isInteger(guests) || guests < 1) {
    throw new ApiError(400, 'Start date, end date and guests are required');
  }
  const pkg = await findPublished(req.params.id);
  if (pkg.type === 'stay' && endDate <= startDate) throw new ApiError(400, 'End date must be after start date');
  const breakdown = await bookingService.quoteFor(pkg, { startDate, endDate, guests, couponCode: req.query.coupon });
  res.json({ success: true, message: 'Price calculated', data: { quote: breakdown } });
});

const bookedDates = asyncHandler(async (req, res) => {
  const [year, month] = String(req.query.month || '').split('-').map(Number);
  if (!year || !month || month < 1 || month > 12) throw new ApiError(400, 'Month must look like 2027-01');
  const pkg = await findPublished(req.params.id);
  const dates = await bookingService.bookedDates(pkg, year, month);
  res.json({ success: true, message: 'Booked dates fetched', data: { dates } });
});

const recommended = asyncHandler(async (req, res) => {
  const past = await Booking.find({ traveller: req.user._id }).distinct('package');
  const pastPackages = await Package.find({ _id: { $in: past } }).populate('destination', 'category');
  const destinations = pastPackages.map((p) => p.destination?._id).filter(Boolean);
  const categories = [...new Set(pastPackages.map((p) => p.destination?.category).filter(Boolean))];
  const sameCategory = categories.length ? await Destination.find({ category: { $in: categories } }).distinct('_id') : [];
  const base = { ...(await publicFilter()), _id: { $nin: past } };

  let packages = [];
  if (past.length) {
    packages = await populateList(
      Package.find({ ...base, destination: { $in: [...destinations, ...sameCategory] } }).sort(sorts.rating).limit(3)
    );
  }
  if (packages.length < 3) {
    const have = packages.map((p) => p._id);
    const more = await populateList(Package.find({ ...base, _id: { $nin: [...past, ...have] } }).sort(sorts.rating).limit(3 - packages.length));
    packages = [...packages, ...more];
  }
  res.json({ success: true, message: 'Recommended packages', data: { packages, personal: past.length > 0 } });
});

const create = asyncHandler(async (req, res) => {
  await checkDestination(req.body.destination);
  const pkg = await Package.create({
    ...req.body,
    priceUnit: priceUnitFor(req.body.type),
    provider: req.user._id,
  });
  res.status(201).json({ success: true, message: 'Package created', data: { package: pkg } });
});

const update = asyncHandler(async (req, res) => {
  const pkg = await findOwned(req);
  await checkDestination(req.body.destination);
  const { status, ...fields } = req.body;
  pkg.set({ ...fields, priceUnit: priceUnitFor(fields.type) });
  await pkg.save();
  res.json({ success: true, message: 'Package updated', data: { package: pkg } });
});

const hasFutureBookings = (packageId) =>
  Booking.countDocuments({
    package: packageId,
    status: { $in: ['pending', 'confirmed'] },
    endDate: { $gte: new Date() },
  });

const remove = asyncHandler(async (req, res) => {
  const pkg = await findOwned(req);
  if (await hasFutureBookings(pkg._id)) {
    throw new ApiError(409, 'This package has upcoming bookings. Pause it instead');
  }
  await pkg.deleteOne();
  res.json({ success: true, message: 'Package deleted', data: {} });
});

const setStatus = asyncHandler(async (req, res) => {
  const pkg = await findOwned(req);
  pkg.status = req.body.status;
  await pkg.save();
  res.json({ success: true, message: `Package ${pkg.status}`, data: { package: pkg } });
});

module.exports = { list, mine, getOne, availability, quote, bookedDates, recommended, create, update, remove, setStatus, publicFilter };
