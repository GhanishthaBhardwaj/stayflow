const mongoose = require('mongoose');
const env = require('./env');

const connectDB = async () => {
  if (!env.mongoUri) {
    throw new Error('MONGO_URI is not set');
  }
  await mongoose.connect(env.mongoUri);
  console.log('MongoDB connected');
};

module.exports = connectDB;
