const Package = require('../models/Package');
const Destination = require('../models/Destination');
const Review = require('../models/Review');
const User = require('../models/User');
const asyncHandler = require('../utils/asyncHandler');

const publicStats = asyncHandler(async (req, res) => {
  const [packages, destinations, providers, rating, reviews] = await Promise.all([
    Package.countDocuments({ status: 'published' }),
    Destination.countDocuments({ isActive: true }),
    User.countDocuments({ role: 'provider', isActive: true }),
    Package.aggregate([{ $match: { status: 'published', reviewCount: { $gt: 0 } } }, { $group: { _id: null, avg: { $avg: '$avgRating' } } }]),
    Review.find({ isHidden: false, rating: { $gte: 4 }, comment: { $exists: true, $ne: '' } })
      .sort({ createdAt: -1 })
      .limit(3)
      .populate('user', 'name')
      .populate({ path: 'package', select: 'title destination', populate: { path: 'destination', select: 'name' } }),
  ]);

  res.json({
    success: true,
    message: 'Stats fetched',
    data: {
      packages,
      destinations,
      providers,
      averageRating: rating[0] ? Math.round(rating[0].avg * 10) / 10 : 0,
      reviews: reviews.map((r) => ({ _id: r._id, rating: r.rating, comment: r.comment, user: r.user?.name, package: r.package?.title, destination: r.package?.destination?.name })),
    },
  });
});

module.exports = { publicStats };
