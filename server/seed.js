const mongoose = require('mongoose');
const connectDB = require('./src/config/db');
const User = require('./src/models/User');

const accounts = [
  { name: 'StayFlow Admin', email: 'admin@stayflow.com', role: 'admin', passwordKey: 'SEED_ADMIN_PASSWORD' },
  { name: 'Demo Provider', email: 'provider@stayflow.com', role: 'provider', passwordKey: 'SEED_PROVIDER_PASSWORD' },
  { name: 'Demo Traveller', email: 'traveller@stayflow.com', role: 'traveller', passwordKey: 'SEED_TRAVELLER_PASSWORD' },
];

const seed = async () => {
  for (const account of accounts) {
    if (!process.env[account.passwordKey]) {
      throw new Error(`${account.passwordKey} is not set in .env`);
    }
  }

  await connectDB();
  await User.deleteMany({ email: { $in: accounts.map((a) => a.email) } });

  for (const { passwordKey, ...account } of accounts) {
    await User.create({ ...account, password: process.env[passwordKey] });
    console.log(`Created ${account.role}: ${account.email}`);
  }

  await mongoose.disconnect();
};

seed().catch(async (err) => {
  console.error(err.message);
  await mongoose.disconnect();
  process.exit(1);
});
