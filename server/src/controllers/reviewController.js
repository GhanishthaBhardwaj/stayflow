const Review = require('../models/Review');
const reviewService = require('../services/reviewService');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

const create = asyncHandler(async (req, res) => {
  const review = await reviewService.addReview(req.user, req.body);
  res.status(201).json({ success: true, message: 'Review added', data: { review } });
});

const remove = asyncHandler(async (req, res) => {
  const review = await Review.findById(req.params.id);
  if (!review) throw new ApiError(404, 'Review not found');
  if (!review.user.equals(req.user._id) && req.user.role !== 'admin') throw new ApiError(403, 'Not your review');
  await reviewService.removeReview(review);
  res.json({ success: true, message: 'Review deleted', data: {} });
});

module.exports = { create, remove };
