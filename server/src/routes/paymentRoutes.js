const express = require('express');
const payment = require('../controllers/paymentController');
const { protect, authorize } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { createOrderSchema, verifyPaymentSchema } = require('../validators/booking');

const router = express.Router();

router.get('/mode', protect, payment.mode);
router.post('/order', protect, authorize('traveller'), validate(createOrderSchema), payment.createOrder);
router.post('/verify', protect, authorize('traveller'), validate(verifyPaymentSchema), payment.verify);

module.exports = router;
