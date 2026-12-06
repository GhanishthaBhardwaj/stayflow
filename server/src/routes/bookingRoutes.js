const express = require('express');
const booking = require('../controllers/bookingController');
const { protect, authorize, requireVerified } = require('../middleware/auth');
const validate = require('../middleware/validate');
const {
  createBookingSchema,
  listBookingsSchema,
  updateStatusSchema,
  cancelBookingSchema,
} = require('../validators/booking');

const router = express.Router();

router.post('/', protect, authorize('traveller'), requireVerified, validate(createBookingSchema), booking.create);
router.get('/mine', protect, authorize('traveller'), validate(listBookingsSchema), booking.mine);
router.get('/provider', protect, authorize('provider'), validate(listBookingsSchema), booking.forProvider);
router.get('/provider/stats', protect, authorize('provider'), booking.providerStats);
router.get('/:id', protect, booking.getOne);
router.patch('/:id/status', protect, authorize('provider', 'admin'), validate(updateStatusSchema), booking.updateStatus);
router.patch('/:id/cancel', protect, authorize('traveller'), validate(cancelBookingSchema), booking.cancel);

module.exports = router;
