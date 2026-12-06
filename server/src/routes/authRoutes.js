const express = require('express');
const auth = require('../controllers/authController');
const { protect } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { authLimiter } = require('../middleware/rateLimiter');
const {
  registerSchema,
  loginSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  verifyEmailSchema,
} = require('../validators/auth');

const router = express.Router();

router.post('/register', authLimiter, validate(registerSchema), auth.register);
router.post('/login', authLimiter, validate(loginSchema), auth.login);
router.post('/logout', protect, auth.logout);
router.get('/me', protect, auth.me);
router.post('/verify-email', protect, validate(verifyEmailSchema), auth.verifyEmail);
router.post('/resend-otp', protect, auth.resendOtp);
router.post('/forgot-password', validate(forgotPasswordSchema), auth.forgotPassword);
router.post('/reset-password/:token', validate(resetPasswordSchema), auth.resetPassword);

module.exports = router;
