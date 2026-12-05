const request = require('supertest');
const app = require('../src/app');
const User = require('../src/models/User');

const userData = {
  name: 'Test User',
  email: 'test@example.com',
  password: 'password123',
  role: 'traveller',
};

const registerUser = (overrides = {}) =>
  request(app)
    .post('/api/auth/register')
    .send({ ...userData, ...overrides });

const loginAs = async (role, overrides = {}) => {
  const email = overrides.email || `${role}@example.com`;
  await User.create({ ...userData, name: role, email, role, ...overrides });
  const res = await request(app).post('/api/auth/login').send({ email, password: overrides.password || userData.password });
  return res.headers['set-cookie'];
};

module.exports = { app, userData, registerUser, loginAs };
