jest.mock('../src/utils/sendEmail', () => jest.fn().mockResolvedValue());

const crypto = require('crypto');
const express = require('express');
const request = require('supertest');
const { app, loginAs, registerUser } = require('./helpers');
const sendEmail = require('../src/utils/sendEmail');
const sanitizeBody = require('../src/middleware/sanitize');
const Destination = require('../src/models/Destination');
const Package = require('../src/models/Package');
const Booking = require('../src/models/Booking');
const Slot = require('../src/models/Slot');
const User = require('../src/models/User');

const iso = (days) => new Date(Date.now() + days * 86400000).toISOString().slice(0, 10);
const otpHash = (id, otp) => crypto.createHash('sha256').update(`${id}:${otp}`).digest('hex');

beforeEach(() => sendEmail.mockClear());

describe('email verification with OTP', () => {
  const signup = async () => {
    const res = await registerUser({ email: 'new@example.com' });
    const user = await User.findOne({ email: 'new@example.com' });
    await User.updateOne({ _id: user._id }, { $set: { otpHash: otpHash(user._id, '123456'), otpExpire: Date.now() + 600000 } });
    return { cookie: res.headers['set-cookie'], user };
  };
  const verify = (cookie, otp) => request(app).post('/api/auth/verify-email').set('Cookie', cookie).send({ otp });

  it('sends a code at signup and stores only its hash', async () => {
    const res = await registerUser({ email: 'new@example.com' });
    expect(res.status).toBe(201);
    expect(res.body.data.user.emailVerified).toBe(false);
    expect(res.body.data.user.otpHash).toBeUndefined();
    expect(sendEmail).toHaveBeenCalledTimes(1);
    const sent = sendEmail.mock.calls[0][0].text.match(/\d{6}/)[0];
    const stored = await User.findOne({ email: 'new@example.com' }).select('+otpHash');
    expect(stored.otpHash).not.toContain(sent);
  });

  it('verifies with the right code and rejects a wrong one', async () => {
    const { cookie } = await signup();
    const wrong = await verify(cookie, '000000');
    expect(wrong.status).toBe(400);
    expect(wrong.body.message).toMatch(/4 tries left/);
    const ok = await verify(cookie, '123456');
    expect(ok.status).toBe(200);
    expect(ok.body.data.user.emailVerified).toBe(true);
  });

  it('blocks after 5 wrong tries, even with the right code', async () => {
    const { cookie } = await signup();
    for (let i = 0; i < 5; i += 1) await verify(cookie, '000000');
    expect((await verify(cookie, '123456')).status).toBe(429);
  });

  it('rejects an expired code', async () => {
    const { cookie, user } = await signup();
    await User.updateOne({ _id: user._id }, { $set: { otpExpire: Date.now() - 1000 } });
    expect((await verify(cookie, '123456')).status).toBe(400);
  });

  it('allows a resend only after 60 seconds', async () => {
    const { cookie, user } = await signup();
    const early = await request(app).post('/api/auth/resend-otp').set('Cookie', cookie);
    expect(early.status).toBe(429);
    await User.updateOne({ _id: user._id }, { $set: { otpSentAt: new Date(Date.now() - 61000) } });
    const later = await request(app).post('/api/auth/resend-otp').set('Cookie', cookie);
    expect(later.status).toBe(200);
  });

  it('stops an unverified user from booking', async () => {
    const { cookie } = await signup();
    const res = await request(app).post('/api/bookings').set('Cookie', cookie).send({ package: '507f1f77bcf86cd799439011', startDate: iso(5), endDate: iso(6), guests: 1 });
    expect(res.status).toBe(403);
    expect(res.body.message).toMatch(/verify your email/i);
  });
});

describe('login lockout', () => {
  const login = (password) => request(app).post('/api/auth/login').send({ email: 'lock@example.com', password });
  beforeEach(() => User.create({ name: 'Lock', email: 'lock@example.com', password: 'password123' }));

  it('locks the account for 15 minutes after 5 wrong passwords', async () => {
    for (let i = 0; i < 4; i += 1) expect((await login('wrong-password')).status).toBe(401);
    const fifth = await login('wrong-password');
    expect(fifth.status).toBe(423);
    expect(fifth.body.message).toMatch(/locked for 15 minutes/);
    expect((await login('password123')).status).toBe(423);
  });

  it('lets the user in again after the lock ends and resets the counter on success', async () => {
    for (let i = 0; i < 5; i += 1) await login('wrong-password');
    await User.updateOne({ email: 'lock@example.com' }, { $set: { lockUntil: new Date(Date.now() - 1000) } });
    expect((await login('password123')).status).toBe(200);
    for (let i = 0; i < 4; i += 1) await login('wrong-password');
    expect((await login('password123')).status).toBe(200);
  });
});

describe('mongo sanitize', () => {
  it('removes keys that start with a dollar sign from the body', async () => {
    const mini = express();
    mini.use(express.json());
    mini.use(sanitizeBody);
    mini.post('/echo', (req, res) => res.json(req.body));
    const res = await request(mini).post('/echo').send({ email: { $gt: '' }, name: 'Asha' });
    expect(JSON.stringify(res.body)).not.toContain('$gt');
    expect(res.body.name).toBe('Asha');
  });
});

describe('no double booking', () => {
  it('gives one 201 and one 409 when two travellers ask for the last spot at once', async () => {
    await Slot.init();
    await Booking.init();
    const destination = await Destination.create({
      name: 'Goa', slug: 'goa', state: 'Goa', category: 'beach', bestTimeToVisit: 'November to February',
      description: 'Beaches, old churches and relaxed food shacks along the Arabian Sea coast.',
    });
    await loginAs('provider', { email: 'host@example.com' });
    const host = await User.findOne({ email: 'host@example.com' });
    const pkg = await Package.create({
      title: 'Last room', type: 'stay', priceUnit: 'per night', price: 3000, capacity: 2,
      description: 'A single room with a garden view, close to the beach.', provider: host._id, destination: destination._id, status: 'published',
    });
    const [a, b] = await Promise.all([loginAs('traveller', { email: 'a@example.com' }), loginAs('traveller', { email: 'b@example.com' })]);
    const send = (cookie) => request(app).post('/api/bookings').set('Cookie', cookie).send({ package: pkg._id.toString(), startDate: iso(10), endDate: iso(12), guests: 2 });

    const results = await Promise.all([send(a), send(b)]);
    expect(results.map((r) => r.status).sort()).toEqual([201, 409]);
    expect(await Booking.countDocuments({ package: pkg._id })).toBe(1);
  });

  it('frees the spot again when the booking is cancelled', async () => {
    await Slot.init();
    const destination = await Destination.create({
      name: 'Goa', slug: 'goa', state: 'Goa', category: 'beach', bestTimeToVisit: 'November to February',
      description: 'Beaches, old churches and relaxed food shacks along the Arabian Sea coast.',
    });
    await loginAs('provider', { email: 'host@example.com' });
    const host = await User.findOne({ email: 'host@example.com' });
    const pkg = await Package.create({
      title: 'Last room', type: 'stay', priceUnit: 'per night', price: 3000, capacity: 2,
      description: 'A single room with a garden view, close to the beach.', provider: host._id, destination: destination._id, status: 'published',
    });
    const a = await loginAs('traveller', { email: 'a@example.com' });
    const b = await loginAs('traveller', { email: 'b@example.com' });
    const body = { package: pkg._id.toString(), startDate: iso(10), endDate: iso(12), guests: 2 };
    const first = await request(app).post('/api/bookings').set('Cookie', a).send(body);
    expect((await request(app).post('/api/bookings').set('Cookie', b).send(body)).status).toBe(409);
    await request(app).patch(`/api/bookings/${first.body.data.booking._id}/cancel`).set('Cookie', a).send({});
    expect((await request(app).post('/api/bookings').set('Cookie', b).send(body)).status).toBe(201);
  });
});

describe('booking confirmed email', () => {
  it('emails the traveller when the host confirms', async () => {
    const hostCookie = await loginAs('provider', { email: 'host@example.com' });
    const host = await User.findOne({ email: 'host@example.com' });
    await loginAs('traveller', { email: 'a@example.com' });
    const traveller = await User.findOne({ email: 'a@example.com' });
    const destination = await Destination.create({
      name: 'Goa', slug: 'goa', state: 'Goa', category: 'beach', bestTimeToVisit: 'November to February',
      description: 'Beaches, old churches and relaxed food shacks along the Arabian Sea coast.',
    });
    const pkg = await Package.create({
      title: 'Last room', type: 'stay', priceUnit: 'per night', price: 3000, capacity: 2,
      description: 'A single room with a garden view, close to the beach.', provider: host._id, destination: destination._id, status: 'published',
    });
    const booking = await Booking.create({
      bookingRef: 'SF-2026-000031', startDate: new Date(`${iso(10)}T00:00:00.000Z`), endDate: new Date(`${iso(12)}T00:00:00.000Z`), guests: 1,
      unitPrice: 3000, totalAmount: 6000, status: 'pending', paymentStatus: 'paid', traveller: traveller._id, package: pkg._id, provider: host._id,
    });
    const res = await request(app).patch(`/api/bookings/${booking._id}/status`).set('Cookie', hostCookie).send({ status: 'confirmed' });
    expect(res.status).toBe(200);
    expect(sendEmail).toHaveBeenCalledWith(expect.objectContaining({ to: 'a@example.com', subject: expect.stringContaining('SF-2026-000031') }));
  });
});
