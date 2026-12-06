const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true, minlength: 8, select: false },
    role: { type: String, enum: ['traveller', 'provider', 'admin'], default: 'traveller' },
    phone: { type: String, trim: true },
    avatarUrl: { type: String, trim: true },
    preferences: {
      budget: { type: Number, min: 0 },
      interests: [{ type: String, trim: true }],
    },
    savedTravellers: [
      {
        name: { type: String, required: true, trim: true },
        age: { type: Number, min: 0 },
        relation: { type: String, trim: true },
      },
    ],
    isActive: { type: Boolean, default: true },
    emailVerified: { type: Boolean, default: true },
    otpHash: { type: String, select: false },
    otpExpire: { type: Date, select: false },
    otpAttempts: { type: Number, default: 0, select: false },
    otpSentAt: { type: Date, select: false },
    loginAttempts: { type: Number, default: 0, select: false },
    lockUntil: { type: Date, select: false },
    resetPasswordToken: { type: String, select: false },
    resetPasswordExpire: { type: Date, select: false },
  },
  { timestamps: true }
);

userSchema.pre('save', async function () {
  if (!this.isModified('password')) return;
  this.password = await bcrypt.hash(this.password, 10);
});

userSchema.methods.comparePassword = function (candidate) {
  return bcrypt.compare(candidate, this.password);
};

module.exports = mongoose.model('User', userSchema);
