require('dotenv').config({ quiet: true });

const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: process.env.PORT || 5000,
  mongoUri: process.env.MONGO_URI,
  jwtSecret: process.env.JWT_SECRET,
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  razorpay: {
    keyId: process.env.RAZORPAY_KEY_ID,
    keySecret: process.env.RAZORPAY_KEY_SECRET,
    baseUrl: process.env.RAZORPAY_BASE_URL || 'https://api.razorpay.com/v1',
  },
  paymentMode: process.env.PAYMENT_MODE,
  serviceFeePercent: Number(process.env.SERVICE_FEE_PERCENT ?? 5),
  gstPercent: Number(process.env.GST_PERCENT ?? 12),
  openWeatherKey: process.env.OPENWEATHER_API_KEY,
  openWeatherUrl: process.env.OPENWEATHER_BASE_URL || 'https://api.openweathermap.org/data/2.5',
  unsplashKey: process.env.UNSPLASH_ACCESS_KEY,
  brevoKey: process.env.BREVO_API_KEY,
  email: { from: process.env.EMAIL_FROM },
};

env.isProduction = env.nodeEnv === 'production';
env.isTest = env.nodeEnv === 'test';

module.exports = env;
