const mongoose = require('mongoose');

const itineraryItemSchema = new mongoose.Schema(
  {
    dayNumber: { type: Number, required: true, min: 1 },
    order: { type: Number, required: true, min: 1 },
    title: { type: String, required: true, trim: true },
    time: { type: String, trim: true },
    location: { type: String, trim: true },
    notes: { type: String, trim: true },
    trip: { type: mongoose.Schema.Types.ObjectId, ref: 'Trip', required: true },
  },
  { timestamps: true }
);

itineraryItemSchema.index({ trip: 1, dayNumber: 1, order: 1 });

module.exports = mongoose.model('ItineraryItem', itineraryItemSchema);
