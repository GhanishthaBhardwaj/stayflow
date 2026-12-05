const express = require('express');
const admin = require('../controllers/adminController');
const { protect, authorize } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { listUsersSchema, userStatusSchema, listBookingsSchema, listReviewsSchema, hideReviewSchema } = require('../validators/admin');

const router = express.Router();

router.use(protect, authorize('admin'));
router.get('/stats', admin.stats);
router.get('/users', validate(listUsersSchema), admin.listUsers);
router.patch('/users/:id/status', validate(userStatusSchema), admin.setUserStatus);
router.get('/bookings', validate(listBookingsSchema), admin.listBookings);
router.get('/reviews', validate(listReviewsSchema), admin.listReviews);
router.patch('/reviews/:id/hide', validate(hideReviewSchema), admin.hideReview);

module.exports = router;
