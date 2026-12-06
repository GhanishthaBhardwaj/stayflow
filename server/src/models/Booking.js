const mongoose = require('mongoose');

const bookingSchema = new mongoose.Schema(
  {
    bookingRef: { type: String, required: true, unique: true },
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },
    guests: { type: Number, required: true, min: 1 },
    unitPrice: { type: Number, required: true, min: 0 },
    baseAmount: { type: Number, min: 0 },
    cleaningFee: { type: Number, default: 0, min: 0 },
    serviceFee: { type: Number, default: 0, min: 0 },
    gst: { type: Number, default: 0, min: 0 },
    couponCode: { type: String, trim: true },
    discount: { type: Number, default: 0, min: 0 },
    totalAmount: { type: Number, required: true, min: 0 },
    status: {
      type: String,
      enum: ['pending', 'confirmed', 'rejected', 'cancelled', 'completed'],
      default: 'pending',
    },
    paymentStatus: { type: String, enum: ['unpaid', 'paid', 'failed', 'refunded'], default: 'unpaid' },
    razorpayOrderId: { type: String },
    razorpayPaymentId: { type: String },
    slotsHeld: { type: Boolean, default: false },
    cancelReason: { type: String, trim: true },
    specialRequests: { type: String, trim: true, maxlength: 300 },
    statusHistory: [
      {
        status: { type: String, required: true },
        by: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        bySystem: { type: Boolean, default: false },
        at: { type: Date, default: Date.now },
      },
    ],
    traveller: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    package: { type: mongoose.Schema.Types.ObjectId, ref: 'Package', required: true },
    provider: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true }
);

bookingSchema.index({ traveller: 1, createdAt: -1 });
bookingSchema.index({ provider: 1, createdAt: -1 });
bookingSchema.index({ package: 1, status: 1, startDate: 1 });

module.exports = mongoose.model('Booking', bookingSchema);
