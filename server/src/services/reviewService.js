const Review = require('../models/Review');
const Booking = require('../models/Booking');
const Package = require('../models/Package');
const ApiError = require('../utils/ApiError');

const recalculate = async (packageId) => {
  const [stats] = await Review.aggregate([
    { $match: { package: packageId, isHidden: false } },
    { $group: { _id: '$package', avg: { $avg: '$rating' }, count: { $sum: 1 } } },
  ]);
  await Package.findByIdAndUpdate(packageId, {
    avgRating: stats ? Math.round(stats.avg * 10) / 10 : 0,
    reviewCount: stats ? stats.count : 0,
  });
};

const addReview = async (user, { booking: bookingId, rating, comment }) => {
  const booking = await Booking.findById(bookingId);
  if (!booking) throw new ApiError(404, 'Booking not found');
  if (!booking.traveller.equals(user._id)) throw new ApiError(403, 'Not your booking');
  if (booking.status !== 'completed') throw new ApiError(400, 'You can review a booking only after it is completed');
  if (await Review.exists({ booking: booking._id })) throw new ApiError(409, 'You have already reviewed this booking');

  const review = await Review.create({ rating, comment, user: user._id, package: booking.package, booking: booking._id });
  await recalculate(booking.package);
  return review;
};

const removeReview = async (review) => {
  await review.deleteOne();
  await recalculate(review.package);
};

const setHidden = async (review, isHidden) => {
  review.isHidden = isHidden;
  await review.save();
  await recalculate(review.package);
  return review;
};

module.exports = { recalculate, addReview, removeReview, setHidden };
