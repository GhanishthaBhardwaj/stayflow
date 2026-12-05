const env = require('./config/env');
const connectDB = require('./config/db');
const app = require('./app');

const start = async () => {
  if (!env.jwtSecret) throw new Error('JWT_SECRET is not set');
  await connectDB();
  app.listen(env.port, () => {
    console.log(`Server running on port ${env.port} (${env.nodeEnv})`);
  });
};

start().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
