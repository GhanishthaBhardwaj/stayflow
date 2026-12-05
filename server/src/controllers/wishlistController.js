const mongoose = require('mongoose');
const Wishlist = require('../models/Wishlist');
const Package = require('../models/Package');
const Destination = require('../models/Destination');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

const list = asyncHandler(async (req, res) => {
  const entries = await Wishlist.find({ user: req.user._id })
    .sort({ createdAt: -1 })
    .populate('item');
  const wishlist = entries.filter((entry) => entry.item);
  await Package.populate(wishlist.filter((entry) => entry.itemType === 'package').map((entry) => entry.item), { path: 'destination', select: 'name slug' });
  res.json({ success: true, message: 'Wishlist fetched', data: { wishlist } });
});

const add = asyncHandler(async (req, res) => {
  const { itemType, item } = req.body;
  const Model = itemType === 'package' ? Package : Destination;
  if (!mongoose.isValidObjectId(item) || !(await Model.exists({ _id: item }))) throw new ApiError(404, 'Item not found');
  if (await Wishlist.exists({ user: req.user._id, itemType, item })) throw new ApiError(409, 'Already in your wishlist');

  const entry = await Wishlist.create({ user: req.user._id, itemType, item, itemModel: itemType === 'package' ? 'Package' : 'Destination' });
  res.status(201).json({ success: true, message: 'Saved to wishlist', data: { entry } });
});

const remove = asyncHandler(async (req, res) => {
  const entry = await Wishlist.findById(req.params.id);
  if (!entry) throw new ApiError(404, 'Saved item not found');
  if (!entry.user.equals(req.user._id)) throw new ApiError(403, 'Not your wishlist');
  await entry.deleteOne();
  res.json({ success: true, message: 'Removed from wishlist', data: {} });
});

module.exports = { list, add, remove };
