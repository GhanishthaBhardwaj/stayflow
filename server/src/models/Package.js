const mongoose = require('mongoose');

const packageSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    type: { type: String, enum: ['stay', 'tour', 'activity'], required: true },
    description: { type: String, required: true, trim: true },
    price: { type: Number, required: true, min: 0 },
    priceUnit: { type: String, enum: ['per night', 'per person'], required: true },
    inclusions: [{ type: String, trim: true }],
    amenities: [{ type: String, trim: true }],
    instantBooking: { type: Boolean, default: false },
    freeCancellation: { type: Boolean, default: false },
    cleaningFee: { type: Number, default: 0, min: 0 },
    capacity: { type: Number, required: true, min: 1 },
    durationDays: { type: Number, default: 1, min: 1 },
    imageUrls: [{ type: String, trim: true }],
    status: { type: String, enum: ['draft', 'published', 'paused'], default: 'draft' },
    avgRating: { type: Number, default: 0, min: 0, max: 5 },
    reviewCount: { type: Number, default: 0, min: 0 },
    provider: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    destination: { type: mongoose.Schema.Types.ObjectId, ref: 'Destination', required: true },
  },
  { timestamps: true }
);

packageSchema.index({ destination: 1 });
packageSchema.index({ provider: 1 });
packageSchema.index({ price: 1 });

module.exports = mongoose.model('Package', packageSchema);
