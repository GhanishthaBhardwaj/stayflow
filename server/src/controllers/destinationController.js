const Destination = require('../models/Destination');
const Package = require('../models/Package');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { getPaging, pagination, escapeRegex } = require('../utils/paginate');
const { publicFilter } = require('./packageController');
const weatherService = require('../services/weatherService');

const makeSlug = (name) =>
  name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

const withStartingPrice = async (destinations) => {
  const ids = destinations.map((d) => d._id);
  const prices = await Package.aggregate([
    { $match: { ...(await publicFilter()), type: 'stay', destination: { $in: ids } } },
    { $group: { _id: '$destination', startingPrice: { $min: '$price' } } },
  ]);
  const byId = new Map(prices.map((p) => [String(p._id), p.startingPrice]));
  return destinations.map((d) => ({ ...d.toObject(), startingPrice: byId.get(String(d._id)) || null }));
};

const list = asyncHandler(async (req, res) => {
  const paging = getPaging(req.query);
  const { search, category, sort } = req.query;
  const isAdmin = req.user && req.user.role === 'admin';

  const filter = isAdmin ? {} : { isActive: true };
  if (category) filter.category = category;
  if (search) {
    const regex = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ name: regex }, { state: regex }, { description: regex }];
  }

  const total = await Destination.countDocuments(filter);
  const found = await Destination.find(filter)
    .sort(sort === 'newest' ? { createdAt: -1 } : { name: 1 })
    .skip(paging.skip)
    .limit(paging.limit);

  res.json({
    success: true,
    message: 'Destinations fetched',
    data: { destinations: await withStartingPrice(found), pagination: pagination(paging, total) },
  });
});

const getOne = asyncHandler(async (req, res) => {
  const isAdmin = req.user && req.user.role === 'admin';
  const destination = await Destination.findOne({ slug: req.params.slug });
  if (!destination || (!destination.isActive && !isAdmin)) throw new ApiError(404, 'Destination not found');

  const packages = await Package.find({ ...(await publicFilter()), destination: destination._id })
    .sort({ avgRating: -1, createdAt: -1 })
    .populate('destination', 'name slug')
    .populate('provider', 'name');
  const [withPrice] = await withStartingPrice([destination]);

  res.json({ success: true, message: 'Destination fetched', data: { destination: withPrice, packages } });
});

const weather = asyncHandler(async (req, res) => {
  const destination = await Destination.findOne({ slug: req.params.slug, isActive: true });
  if (!destination) throw new ApiError(404, 'Destination not found');
  const data = await weatherService.getWeather(destination);
  res.json({ success: true, message: 'Weather fetched', data: { weather: data } });
});

const create = asyncHandler(async (req, res) => {
  const destination = await Destination.create({
    ...req.body,
    slug: makeSlug(req.body.name),
    createdBy: req.user._id,
  });
  res.status(201).json({ success: true, message: 'Destination created', data: { destination } });
});

const update = asyncHandler(async (req, res) => {
  const destination = await Destination.findById(req.params.id);
  if (!destination) throw new ApiError(404, 'Destination not found');

  destination.set(req.body);
  if (destination.isModified('name')) destination.slug = makeSlug(destination.name);
  await destination.save();
  res.json({ success: true, message: 'Destination updated', data: { destination } });
});

const remove = asyncHandler(async (req, res) => {
  const destination = await Destination.findById(req.params.id);
  if (!destination) throw new ApiError(404, 'Destination not found');
  if (await Package.exists({ destination: destination._id })) {
    throw new ApiError(409, 'This destination still has packages. Remove or move them first');
  }
  await destination.deleteOne();
  res.json({ success: true, message: 'Destination deleted', data: {} });
});

module.exports = { list, getOne, weather, create, update, remove };
