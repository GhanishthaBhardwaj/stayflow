const crypto = require('crypto');
const request = require('supertest');
const mongoose = require('mongoose');
const { app, loginAs } = require('./helpers');
const env = require('../src/config/env');
const Destination = require('../src/models/Destination');
const Package = require('../src/models/Package');
const Booking = require('../src/models/Booking');
const User = require('../src/models/User');

const iso = (days) => new Date(Date.now() + days * 86400000).toISOString().slice(0, 10);
const sign = (orderId, paymentId, secret = 'test_secret') => crypto.createHmac('sha256', secret).update(`${orderId}|${paymentId}`).digest('hex');

let travellerCookie;
let bookingId;
let fetchMock;

beforeEach(async () => {
  const destination = await Destination.create({
    name: 'Goa', slug: 'goa', state: 'Goa', category: 'beach', bestTimeToVisit: 'November to February',
    description: 'Beaches, old churches and relaxed food shacks along the Arabian Sea coast.',
  });
  const host = await User.create({ name: 'Host', email: 'host@example.com', password: 'password123', role: 'provider' });
  const villa = await Package.create({
    title: 'Ocean View Villa', type: 'stay', priceUnit: 'per night', price: 4200, capacity: 4, status: 'published',
    description: 'A beachfront villa with a private pool and a sea-view deck.', provider: host._id, destination: destination._id,
  });
  travellerCookie = await loginAs('traveller', { email: 'a@example.com' });
  const created = await request(app).post('/api/bookings').set('Cookie', travellerCookie)
    .send({ package: villa._id.toString(), startDate: iso(10), endDate: iso(13), guests: 2 });
  bookingId = created.body.data.booking._id;

  fetchMock = jest.spyOn(global, 'fetch').mockImplementation(async () => ({
    ok: true,
    json: async () => ({ id: 'order_TEST1', amount: 1260000, currency: 'INR' }),
  }));
});

afterEach(() => {
  fetchMock.mockRestore();
});

const makeOrder = (cookie = travellerCookie, id = bookingId) => request(app).post('/api/payments/order').set('Cookie', cookie).send({ bookingId: id });
const verify = (body, cookie = travellerCookie) => request(app).post('/api/payments/verify').set('Cookie', cookie).send({ bookingId, ...body });

describe('POST /api/payments/order', () => {
  it('creates a test order for the booking total in paise and stores the order id', async () => {
    const res = await makeOrder();
    expect(res.status).toBe(200);
    expect(res.body.data.order).toMatchObject({ orderId: 'order_TEST1', currency: 'INR', keyId: 'rzp_test_key' });

    const [url, options] = fetchMock.mock.calls[0];
    expect(url).toBe('https://api.razorpay.com/v1/orders');
    expect(options.headers.Authorization).toBe(`Basic ${Buffer.from('rzp_test_key:test_secret').toString('base64')}`);
    const sent = JSON.parse(options.body);
    expect(sent.amount).toBe(1260000);
    expect(sent.receipt).toMatch(/^SF-/);
    expect((await Booking.findById(bookingId)).razorpayOrderId).toBe('order_TEST1');
  });

  it('returns 401, 403 (provider), 403 (other traveller), 404 and 400', async () => {
    expect((await request(app).post('/api/payments/order').send({ bookingId })).status).toBe(401);
    expect((await makeOrder(await loginAs('provider'))).status).toBe(403);
    expect((await makeOrder(await loginAs('traveller', { email: 'b@example.com' }))).status).toBe(403);
    expect((await makeOrder(travellerCookie, new mongoose.Types.ObjectId().toString())).status).toBe(404);
    expect((await request(app).post('/api/payments/order').set('Cookie', travellerCookie).send({})).status).toBe(400);
    expect((await makeOrder(travellerCookie, 'nope')).status).toBe(400);
  });

  it('returns 400 for a booking that is not pending and 409 for one that is already paid', async () => {
    await Booking.updateOne({ _id: bookingId }, { $set: { status: 'cancelled' } });
    expect((await makeOrder()).status).toBe(400);
    await Booking.updateOne({ _id: bookingId }, { $set: { status: 'pending', paymentStatus: 'paid' } });
    expect((await makeOrder()).status).toBe(409);
  });

  it('falls back to a mock order when the Razorpay keys are missing and returns 502 when Razorpay refuses', async () => {
    const keys = { ...env.razorpay };
    env.razorpay.keyId = undefined;
    const mock = await makeOrder();
    expect(mock.status).toBe(200);
    expect(mock.body.data.order.mode).toBe('mock');
    Object.assign(env.razorpay, keys);
    fetchMock.mockImplementation(async () => ({ ok: false, json: async () => ({}) }));
    expect((await makeOrder()).status).toBe(502);
  });
});

describe('POST /api/payments/verify', () => {
  it('marks the booking paid when the signature is right', async () => {
    await makeOrder();
    const res = await verify({ razorpay_order_id: 'order_TEST1', razorpay_payment_id: 'pay_TEST8F3K2', razorpay_signature: sign('order_TEST1', 'pay_TEST8F3K2') });
    expect(res.status).toBe(200);
    expect(res.body.data.booking).toMatchObject({ paymentStatus: 'paid', razorpayPaymentId: 'pay_TEST8F3K2', status: 'pending' });
  });

  it('sets failed on a wrong signature, then allows a retry that succeeds', async () => {
    await makeOrder();
    const bad = await verify({ razorpay_order_id: 'order_TEST1', razorpay_payment_id: 'pay_1', razorpay_signature: sign('order_TEST1', 'pay_1', 'wrong_secret') });
    expect(bad.status).toBe(400);
    expect((await Booking.findById(bookingId)).paymentStatus).toBe('failed');

    expect((await makeOrder()).status).toBe(200);
    const good = await verify({ razorpay_order_id: 'order_TEST1', razorpay_payment_id: 'pay_2', razorpay_signature: sign('order_TEST1', 'pay_2') });
    expect(good.status).toBe(200);
    expect((await Booking.findById(bookingId)).paymentStatus).toBe('paid');
  });

  it('rejects a signature for another order id', async () => {
    await makeOrder();
    const res = await verify({ razorpay_order_id: 'order_OTHER', razorpay_payment_id: 'pay_1', razorpay_signature: sign('order_OTHER', 'pay_1') });
    expect(res.status).toBe(400);
    expect((await Booking.findById(bookingId)).paymentStatus).toBe('failed');
  });

  it('sets failed when the checkout is closed and the traveller can retry', async () => {
    await makeOrder();
    const res = await verify({ failed: true });
    expect(res.status).toBe(200);
    expect(res.body.data.booking.paymentStatus).toBe('failed');
    expect((await makeOrder()).status).toBe(200);
  });

  it('returns 409 for a booking that is already paid', async () => {
    await makeOrder();
    const body = { razorpay_order_id: 'order_TEST1', razorpay_payment_id: 'pay_1', razorpay_signature: sign('order_TEST1', 'pay_1') };
    await verify(body);
    expect((await verify(body)).status).toBe(409);
  });

  it('returns 401, 403 (provider), 403 (other traveller), 404 and 400', async () => {
    const body = { razorpay_order_id: 'order_TEST1', razorpay_payment_id: 'pay_1', razorpay_signature: 'x' };
    expect((await request(app).post('/api/payments/verify').send({ bookingId, ...body })).status).toBe(401);
    expect((await verify(body, await loginAs('provider'))).status).toBe(403);
    expect((await verify(body, await loginAs('traveller', { email: 'b@example.com' }))).status).toBe(403);
    expect((await request(app).post('/api/payments/verify').set('Cookie', travellerCookie)
      .send({ bookingId: new mongoose.Types.ObjectId().toString(), ...body })).status).toBe(404);
    expect((await verify({})).status).toBe(400);
    expect((await verify({ razorpay_order_id: 'order_TEST1' })).status).toBe(400);
    expect((await Booking.findById(bookingId)).paymentStatus).toBe('unpaid');
  });

  it('does not accept payment for a cancelled booking', async () => {
    await makeOrder();
    await Booking.updateOne({ _id: bookingId }, { $set: { status: 'cancelled' } });
    const res = await verify({ razorpay_order_id: 'order_TEST1', razorpay_payment_id: 'pay_1', razorpay_signature: sign('order_TEST1', 'pay_1') });
    expect(res.status).toBe(400);
  });
});

describe('payment and booking flow', () => {
  it('a paid booking can be confirmed by the host, and overbooking the same dates gets 409', async () => {
    await makeOrder();
    await verify({ razorpay_order_id: 'order_TEST1', razorpay_payment_id: 'pay_1', razorpay_signature: sign('order_TEST1', 'pay_1') });
    const login = await request(app).post('/api/auth/login').send({ email: 'host@example.com', password: 'password123' });
    const confirm = await request(app).patch(`/api/bookings/${bookingId}/status`).set('Cookie', login.headers['set-cookie']).send({ status: 'confirmed' });
    expect(confirm.status).toBe(200);
    expect(confirm.body.data.booking).toMatchObject({ status: 'confirmed', paymentStatus: 'paid' });

    const other = await loginAs('traveller', { email: 'b@example.com' });
    const pkg = (await Booking.findById(bookingId)).package;
    const over = await request(app).post('/api/bookings').set('Cookie', other)
      .send({ package: pkg.toString(), startDate: iso(11), endDate: iso(12), guests: 3 });
    expect(over.status).toBe(409);
    expect(over.body.message).toBe('Selected dates are not available');
  });
});
