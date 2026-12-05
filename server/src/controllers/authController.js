const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const env = require('../config/env');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const sendEmail = require('../utils/sendEmail');

const cookieOptions = {
  httpOnly: true,
  secure: env.isProduction,
  sameSite: 'lax',
  maxAge: 7 * 24 * 60 * 60 * 1000,
};

const sendToken = (res, user, statusCode, message) => {
  const token = jwt.sign({ id: user._id, role: user.role }, env.jwtSecret, { expiresIn: '7d' });
  res.cookie('token', token, cookieOptions);
  res.status(statusCode).json({ success: true, message, data: { user: publicUser(user) } });
};

const publicUser = (user) => {
  const obj = user.toObject();
  delete obj.password;
  delete obj.resetPasswordToken;
  delete obj.resetPasswordExpire;
  delete obj.__v;
  return obj;
};

const register = asyncHandler(async (req, res) => {
  const { name, email, password, role, phone } = req.body;
  const user = await User.create({ name, email, password, role, phone });
  sendToken(res, user, 201, 'Registered successfully');
});

const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email }).select('+password');
  if (!user || !(await user.comparePassword(password))) {
    throw new ApiError(401, 'Invalid email or password');
  }
  if (!user.isActive) throw new ApiError(403, 'Your account has been deactivated');
  sendToken(res, user, 200, 'Logged in');
});

const logout = asyncHandler(async (req, res) => {
  res.clearCookie('token', { ...cookieOptions, maxAge: undefined });
  res.json({ success: true, message: 'Logged out', data: {} });
});

const me = asyncHandler(async (req, res) => {
  res.json({ success: true, message: 'Current user', data: { user: publicUser(req.user) } });
});

const forgotPassword = asyncHandler(async (req, res) => {
  const user = await User.findOne({ email: req.body.email });
  if (user && user.isActive) {
    const token = crypto.randomBytes(32).toString('hex');
    user.resetPasswordToken = crypto.createHash('sha256').update(token).digest('hex');
    user.resetPasswordExpire = Date.now() + 15 * 60 * 1000;
    await user.save();
    const link = `${env.clientUrl}/reset-password/${token}`;
    await sendEmail({
      to: user.email,
      subject: 'Reset your StayFlow password',
      text: `Use this link to reset your password. It expires in 15 minutes.\n${link}`,
    });
  }
  res.json({
    success: true,
    message: 'If that email is registered, a reset link has been sent',
    data: {},
  });
});

const resetPassword = asyncHandler(async (req, res) => {
  const hashed = crypto.createHash('sha256').update(req.params.token).digest('hex');
  const user = await User.findOne({
    resetPasswordToken: hashed,
    resetPasswordExpire: { $gt: Date.now() },
  }).select('+resetPasswordToken +resetPasswordExpire');
  if (!user) throw new ApiError(400, 'Reset link is invalid or has expired');

  user.password = req.body.password;
  user.resetPasswordToken = undefined;
  user.resetPasswordExpire = undefined;
  await user.save();
  res.json({ success: true, message: 'Password reset. You can now log in', data: {} });
});

module.exports = { register, login, logout, me, forgotPassword, resetPassword, publicUser };
