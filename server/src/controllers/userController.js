const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { publicUser } = require('./authController');

const updateMe = asyncHandler(async (req, res) => {
  const { name, phone, avatarUrl, preferences, savedTravellers } = req.body;
  const user = req.user;

  if (name !== undefined) user.name = name;
  if (phone !== undefined) user.phone = phone;
  if (avatarUrl !== undefined) user.avatarUrl = avatarUrl;
  if (preferences !== undefined) {
    if (preferences.budget !== undefined) user.preferences.budget = preferences.budget;
    if (preferences.interests !== undefined) user.preferences.interests = preferences.interests;
  }
  if (savedTravellers !== undefined) user.savedTravellers = savedTravellers;

  await user.save();
  res.json({ success: true, message: 'Profile updated', data: { user: publicUser(user) } });
});

const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  const user = await User.findById(req.user._id).select('+password');
  if (!(await user.comparePassword(currentPassword))) {
    throw new ApiError(400, 'Current password is incorrect');
  }
  user.password = newPassword;
  await user.save();
  res.json({ success: true, message: 'Password changed', data: {} });
});

module.exports = { updateMe, changePassword };
