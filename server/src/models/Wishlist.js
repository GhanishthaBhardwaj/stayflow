const mongoose = require('mongoose');

const wishlistSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    itemType: { type: String, enum: ['package', 'destination'], required: true },
    itemModel: { type: String, enum: ['Package', 'Destination'], required: true },
    item: { type: mongoose.Schema.Types.ObjectId, required: true, refPath: 'itemModel' },
  },
  { timestamps: true }
);

wishlistSchema.index({ user: 1, itemType: 1, item: 1 }, { unique: true });

module.exports = mongoose.model('Wishlist', wishlistSchema);
