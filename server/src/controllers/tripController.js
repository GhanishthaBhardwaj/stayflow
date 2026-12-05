const mongoose = require('mongoose');
const Trip = require('../models/Trip');
const ItineraryItem = require('../models/ItineraryItem');
const Destination = require('../models/Destination');
const Package = require('../models/Package');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { getPaging, pagination } = require('../utils/paginate');
const { publicFilter } = require('./packageController');

const DAY = 86400000;

const dayCount = (trip) => Math.round((trip.endDate - trip.startDate) / DAY) + 1;

const findOwnTrip = async (req) => {
  const trip = await Trip.findById(req.params.id);
  if (!trip) throw new ApiError(404, 'Trip not found');
  if (!trip.user.equals(req.user._id)) throw new ApiError(403, 'Not your trip');
  return trip;
};

const findItem = async (trip, itemId) => {
  if (!mongoose.isValidObjectId(itemId)) throw new ApiError(400, 'Invalid itemId');
  const item = await ItineraryItem.findOne({ _id: itemId, trip: trip._id });
  if (!item) throw new ApiError(404, 'Itinerary item not found');
  return item;
};

const checkDestination = async (id) => {
  if (!mongoose.isValidObjectId(id) || !(await Destination.exists({ _id: id }))) {
    throw new ApiError(400, 'Destination not found');
  }
};

const checkDay = (trip, dayNumber) => {
  if (dayNumber > dayCount(trip)) throw new ApiError(400, `This trip has only ${dayCount(trip)} days`);
};

const nextOrder = async (tripId, dayNumber) => {
  const last = await ItineraryItem.findOne({ trip: tripId, dayNumber }).sort({ order: -1 });
  return last ? last.order + 1 : 1;
};

const estimateCost = async (trip) => {
  const days = dayCount(trip);
  const nights = Math.max(days - 1, 1);
  const base = { ...(await publicFilter()), destination: trip.destination._id || trip.destination };
  const cheapest = async (type) => {
    const found = await Package.findOne({ ...base, type }).sort({ price: 1 });
    return found ? found.price : null;
  };
  const stay = await cheapest('stay');
  const activity = await cheapest('activity');
  const stayTotal = stay ? stay * nights : 0;
  const activityTotal = activity ? activity * trip.travellersCount : 0;
  return { nights, stayPerNight: stay, stayTotal, activityPerPerson: activity, activityTotal, total: stayTotal + activityTotal };
};

const withDays = async (trip) => {
  const items = await ItineraryItem.find({ trip: trip._id }).sort({ dayNumber: 1, order: 1 });
  const total = dayCount(trip);
  const days = Array.from({ length: total }, (_, i) => ({
    dayNumber: i + 1,
    date: new Date(trip.startDate.getTime() + i * DAY),
    items: items.filter((item) => item.dayNumber === i + 1),
  }));
  return { ...trip.toObject(), dayCount: total, itemCount: items.length, days, estimate: await estimateCost(trip) };
};

const list = asyncHandler(async (req, res) => {
  const paging = getPaging(req.query);
  const filter = { user: req.user._id };
  const total = await Trip.countDocuments(filter);
  const trips = await Trip.find(filter)
    .sort({ startDate: 1 })
    .skip(paging.skip)
    .limit(paging.limit)
    .populate('destination', 'name slug imageUrls');

  const counts = await ItineraryItem.aggregate([
    { $match: { trip: { $in: trips.map((t) => t._id) } } },
    { $group: { _id: '$trip', count: { $sum: 1 } } },
  ]);
  const byTrip = new Map(counts.map((c) => [String(c._id), c.count]));

  const data = trips.map((trip) => ({ ...trip.toObject(), dayCount: dayCount(trip), itemCount: byTrip.get(String(trip._id)) || 0 }));
  res.json({ success: true, message: 'Trips fetched', data: { trips: data, pagination: pagination(paging, total) } });
});

const create = asyncHandler(async (req, res) => {
  await checkDestination(req.body.destination);
  const trip = await Trip.create({ ...req.body, user: req.user._id });
  res.status(201).json({ success: true, message: 'Trip created', data: { trip } });
});

const getOne = asyncHandler(async (req, res) => {
  const trip = await findOwnTrip(req);
  await trip.populate('destination', 'name slug imageUrls bestTimeToVisit state');
  res.json({ success: true, message: 'Trip fetched', data: { trip: await withDays(trip) } });
});

const update = asyncHandler(async (req, res) => {
  const trip = await findOwnTrip(req);
  await checkDestination(req.body.destination);
  trip.set(req.body);
  const last = await ItineraryItem.findOne({ trip: trip._id }).sort({ dayNumber: -1 });
  if (last && last.dayNumber > dayCount(trip)) {
    throw new ApiError(400, `Day ${last.dayNumber} still has items. Move or remove them before shortening the trip`);
  }
  await trip.save();
  res.json({ success: true, message: 'Trip updated', data: { trip } });
});

const remove = asyncHandler(async (req, res) => {
  const trip = await findOwnTrip(req);
  await ItineraryItem.deleteMany({ trip: trip._id });
  await trip.deleteOne();
  res.json({ success: true, message: 'Trip deleted', data: {} });
});

const addItem = asyncHandler(async (req, res) => {
  const trip = await findOwnTrip(req);
  checkDay(trip, req.body.dayNumber);
  const item = await ItineraryItem.create({
    ...req.body,
    trip: trip._id,
    order: await nextOrder(trip._id, req.body.dayNumber),
  });
  res.status(201).json({ success: true, message: 'Item added', data: { item } });
});

const updateItem = asyncHandler(async (req, res) => {
  const trip = await findOwnTrip(req);
  const item = await findItem(trip, req.params.itemId);
  checkDay(trip, req.body.dayNumber);
  if (req.body.dayNumber !== item.dayNumber) {
    item.order = await nextOrder(trip._id, req.body.dayNumber);
  }
  item.set(req.body);
  await item.save();
  res.json({ success: true, message: 'Item updated', data: { item } });
});

const removeItem = asyncHandler(async (req, res) => {
  const trip = await findOwnTrip(req);
  const item = await findItem(trip, req.params.itemId);
  await item.deleteOne();
  res.json({ success: true, message: 'Item removed', data: {} });
});

const moveItem = asyncHandler(async (req, res) => {
  const trip = await findOwnTrip(req);
  const item = await findItem(trip, req.params.itemId);
  const day = await ItineraryItem.find({ trip: trip._id, dayNumber: item.dayNumber }).sort({ order: 1 });
  const index = day.findIndex((other) => other._id.equals(item._id));
  const neighbour = day[req.body.direction === 'up' ? index - 1 : index + 1];
  if (!neighbour) {
    throw new ApiError(400, req.body.direction === 'up' ? 'Already the first item of the day' : 'Already the last item of the day');
  }

  const swap = item.order;
  item.order = neighbour.order;
  neighbour.order = swap;
  await item.save();
  await neighbour.save();

  const items = await ItineraryItem.find({ trip: trip._id, dayNumber: item.dayNumber }).sort({ order: 1 });
  res.json({ success: true, message: 'Item moved', data: { items } });
});

module.exports = { list, create, getOne, update, remove, addItem, updateItem, removeItem, moveItem };
