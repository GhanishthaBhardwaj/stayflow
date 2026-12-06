const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const env = require('../config/env');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const sendEmail = require('../utils/sendEmail');

const OTP_MINUTES = 10;
const MAX_OTP_TRIES = 5;
const RESEND_SECONDS = 60;
const MAX_LOGIN_TRIES = 5;
const LOCK_MINUTES = 15;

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
  delete obj.otpHash;
  delete obj.otpExpire;
  delete obj.otpAttempts;
  delete obj.otpSentAt;
  delete obj.loginAttempts;
  delete obj.lockUntil;
  delete obj.__v;
  return obj;
};

const hashOtp = (userId, otp) => crypto.createHash('sha256').update(`${userId}:${otp}`).digest('hex');

const issueOtp = async (user) => {
  const otp = String(crypto.randomInt(0, 1000000)).padStart(6, '0');
  user.otpHash = hashOtp(user._id, otp);
  user.otpExpire = Date.now() + OTP_MINUTES * 60 * 1000;
  user.otpAttempts = 0;
  user.otpSentAt = Date.now();
  await user.save();
  await sendEmail({
    to: user.email,
    subject: 'Your StayFlow verification code',
    text: `Your verification code is ${otp}. It expires in ${OTP_MINUTES} minutes.`,
  }).catch(() => null);
};

const register = asyncHandler(async (req, res) => {
  const { name, email, password, role, phone } = req.body;
  const user = await User.create({ name, email, password, role, phone, emailVerified: false });
  await issueOtp(user);
  sendToken(res, user, 201, 'Registered. Enter the code we emailed you to verify your account');
});

const verifyEmail = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).select('+otpHash +otpExpire +otpAttempts');
  if (user.emailVerified) return res.json({ success: true, message: 'Email already verified', data: { user: publicUser(user) } });
  if (!user.otpHash || !user.otpExpire || user.otpExpire < Date.now()) throw new ApiError(400, 'This code has expired. Request a new one');
  if (user.otpAttempts >= MAX_OTP_TRIES) throw new ApiError(429, 'Too many wrong codes. Request a new one');

  if (hashOtp(user._id, req.body.otp) !== user.otpHash) {
    user.otpAttempts += 1;
    await user.save();
    const left = MAX_OTP_TRIES - user.otpAttempts;
    throw new ApiError(400, left > 0 ? `Wrong code. ${left} ${left === 1 ? 'try' : 'tries'} left` : 'Too many wrong codes. Request a new one');
  }

  user.emailVerified = true;
  user.otpHash = undefined;
  user.otpExpire = undefined;
  user.otpAttempts = 0;
  await user.save();
  res.json({ success: true, message: 'Email verified', data: { user: publicUser(user) } });
});

const resendOtp = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).select('+otpSentAt');
  if (user.emailVerified) throw new ApiError(400, 'Email already verified');
  const wait = user.otpSentAt ? Math.ceil((user.otpSentAt.getTime() + RESEND_SECONDS * 1000 - Date.now()) / 1000) : 0;
  if (wait > 0) throw new ApiError(429, `Please wait ${wait} seconds before asking for a new code`);
  await issueOtp(user);
  res.json({ success: true, message: 'A new code has been sent', data: {} });
});

const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email }).select('+password +loginAttempts +lockUntil');
  if (user && user.lockUntil && user.lockUntil > Date.now()) {
    const minutes = Math.ceil((user.lockUntil - Date.now()) / 60000);
    throw new ApiError(423, `Too many wrong passwords. This account is locked for ${minutes} more ${minutes === 1 ? 'minute' : 'minutes'}`);
  }
  if (!user || !(await user.comparePassword(password))) {
    if (user) {
      user.loginAttempts = (user.loginAttempts || 0) + 1;
      if (user.loginAttempts >= MAX_LOGIN_TRIES) {
        user.loginAttempts = 0;
        user.lockUntil = Date.now() + LOCK_MINUTES * 60 * 1000;
        await user.save();
        throw new ApiError(423, `Too many wrong passwords. This account is locked for ${LOCK_MINUTES} minutes`);
      }
      await user.save();
    }
    throw new ApiError(401, 'Invalid email or password');
  }
  if (user.loginAttempts || user.lockUntil) {
    user.loginAttempts = 0;
    user.lockUntil = undefined;
    await user.save();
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

module.exports = { verifyEmail, resendOtp, register, login, logout, me, forgotPassword, resetPassword, publicUser };
