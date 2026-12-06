const mongoose = require('mongoose');

const slotSchema = new mongoose.Schema({
  package: { type: mongoose.Schema.Types.ObjectId, ref: 'Package', required: true },
  day: { type: String, required: true },
  guests: { type: Number, default: 0, min: 0 },
});

slotSchema.index({ package: 1, day: 1 }, { unique: true });

module.exports = mongoose.model('Slot', slotSchema);
