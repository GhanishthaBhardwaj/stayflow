const env = require('./config/env');
const connectDB = require('./config/db');
const app = require('./app');

const checkEnv = () => {
  const required = { MONGO_URI: env.mongoUri, JWT_SECRET: env.jwtSecret };
  const optional = {
    BREVO_API_KEY: env.brevoKey,
    EMAIL_FROM: env.email.from,
    OPENWEATHER_API_KEY: env.openWeatherKey,
  };
  if (env.paymentMode === 'razorpay') {
    optional.RAZORPAY_KEY_ID = env.razorpay.keyId;
    optional.RAZORPAY_KEY_SECRET = env.razorpay.keySecret;
  }
  const missing = Object.keys(required).filter((name) => !required[name]);
  if (missing.length) throw new Error(`Missing required environment variables: ${missing.join(', ')}`);
  const skipped = Object.keys(optional).filter((name) => !optional[name]);
  if (skipped.length) console.warn(`Optional environment variables not set: ${skipped.join(', ')}`);
};

const start = async () => {
  checkEnv();
  await connectDB();
  app.listen(env.port, () => {
    console.log(`Server running on port ${env.port} (${env.nodeEnv})`);
  });
};

start().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
