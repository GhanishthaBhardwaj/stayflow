const request = require('supertest');
const { app, loginAs } = require('./helpers');
const env = require('../src/config/env');
const { priceBreakdown } = require('../src/utils/pricing');
const Destination = require('../src/models/Destination');
const Package = require('../src/models/Package');
const Booking = require('../src/models/Booking');
const Coupon = require('../src/models/Coupon');
const User = require('../src/models/User');

const iso = (days) => new Date(Date.now() + days * 86400000).toISOString().slice(0, 10);

let destination;
let host;
let villa;

beforeEach(async () => {
  destination = await Destination.create({
    name: 'Udaipur', slug: 'udaipur', state: 'Rajasthan', category: 'heritage', bestTimeToVisit: 'October to March',
    description: 'Lakes, palaces and old city lanes in southern Rajasthan.',
  });
  await loginAs('provider', { email: 'host@example.com' });
  host = await User.findOne({ email: 'host@example.com' });
  villa = await Package.create({
    title: 'Lakeside haveli suite', type: 'stay', priceUnit: 'per night', price: 8400, capacity: 4, cleaningFee: 800,
    amenities: ['Pool', 'Breakfast'], instantBooking: true, freeCancellation: false,
    description: 'A restored haveli on the edge of the lake with a rooftop terrace.',
    provider: host._id, destination: destination._id, status: 'published',
  });
  await Coupon.create([
    { code: 'FIRSTTRIP', type: 'percent', value: 15, maxDiscount: 1500 },
    { code: 'MONSOON15', type: 'percent', value: 15 },
    { code: 'WEEKEND500', type: 'flat', value: 500 },
  ]);
});

describe('price breakdown', () => {
  const rates = { serviceFeePercent: env.serviceFeePercent, gstPercent: env.gstPercent };
  beforeEach(() => Object.assign(env, { serviceFeePercent: 5, gstPercent: 12 }));
  afterEach(() => Object.assign(env, rates));

  it('adds service fee and GST, then subtracts a capped percent coupon', () => {
    const firstTrip = { code: 'FIRSTTRIP', type: 'percent', value: 15, maxDiscount: 1500 };
    const result = priceBreakdown({ base: 25200, cleaningFee: 800, coupon: firstTrip });
    expect(result).toMatchObject({ serviceFee: 1260, gst: 3271, discount: 1500, totalAmount: 25200 + 800 + 1260 + 3271 - 1500 });
  });

  it('handles a flat coupon and no coupon', () => {
    expect(priceBreakdown({ base: 1000, coupon: { code: 'WEEKEND500', type: 'flat', value: 500 } }).discount).toBe(500);
    expect(priceBreakdown({ base: 400, coupon: { code: 'WEEKEND500', type: 'flat', value: 500 } }).discount).toBe(400);
    expect(priceBreakdown({ base: 1000 }).discount).toBe(0);
  });
});

describe('GET /api/packages/:id/quote', () => {
  const quote = (query) => request(app).get(`/api/packages/${villa._id}/quote`).query(query);

  it('returns nights x price, cleaning fee and the coupon discount', async () => {
    const res = await quote({ startDate: iso(10), endDate: iso(13), guests: 2, coupon: 'firsttrip' });
    expect(res.status).toBe(200);
    expect(res.body.data.quote).toMatchObject({ baseAmount: 25200, units: 3, cleaningFee: 800, couponCode: 'FIRSTTRIP', discount: 1500 });
  });

  it('rejects an unknown coupon and missing dates', async () => {
    expect((await quote({ startDate: iso(10), endDate: iso(13), guests: 2, coupon: 'NOPE' })).status).toBe(400);
    expect((await quote({ guests: 2 })).status).toBe(400);
  });
});

describe('coupon saved on the booking', () => {
  it('stores the breakdown and the discount', async () => {
    const cookie = await loginAs('traveller', { email: 'asha@example.com' });
    const res = await request(app).post('/api/bookings').set('Cookie', cookie)
      .send({ package: villa._id.toString(), startDate: iso(10), endDate: iso(12), guests: 2, couponCode: 'WEEKEND500' });
    expect(res.status).toBe(201);
    expect(res.body.data.booking).toMatchObject({ baseAmount: 16800, cleaningFee: 800, couponCode: 'WEEKEND500', discount: 500, totalAmount: 17100 });
  });

  it('refuses a booking with a bad coupon', async () => {
    const cookie = await loginAs('traveller', { email: 'asha@example.com' });
    const res = await request(app).post('/api/bookings').set('Cookie', cookie)
      .send({ package: villa._id.toString(), startDate: iso(10), endDate: iso(12), guests: 2, couponCode: 'FAKE' });
    expect(res.status).toBe(400);
  });
});

describe('package filters', () => {
  it('filters by amenities, instant booking and free cancellation', async () => {
    await Package.create({
      title: 'Garden room', type: 'stay', priceUnit: 'per night', price: 3000, capacity: 2, amenities: ['Wi-Fi'],
      freeCancellation: true, description: 'A quiet garden room near the old city market.',
      provider: host._id, destination: destination._id, status: 'published',
    });
    const get = (q) => request(app).get('/api/packages').query(q).then((r) => r.body.data.packages.map((p) => p.title));
    expect(await get({ amenities: 'pool,breakfast' })).toEqual(['Lakeside haveli suite']);
    expect(await get({ instantBooking: 'true' })).toEqual(['Lakeside haveli suite']);
    expect(await get({ freeCancellation: 'true' })).toEqual(['Garden room']);
    expect(await get({ amenities: 'Parking' })).toEqual([]);
  });
});

describe('GET /api/packages/:id/booked-dates', () => {
  it('lists only the days that are full', async () => {
    const traveller = await User.create({ name: 'Asha', email: 'a@example.com', password: 'password123', role: 'traveller' });
    const month = iso(40).slice(0, 7);
    const start = new Date(`${month}-10T00:00:00.000Z`);
    await Booking.create({
      bookingRef: 'SF-2026-000001', startDate: start, endDate: new Date(`${month}-12T00:00:00.000Z`), guests: 4,
      unitPrice: 8400, totalAmount: 16800, status: 'confirmed', traveller: traveller._id, package: villa._id, provider: host._id,
    });
    const res = await request(app).get(`/api/packages/${villa._id}/booked-dates`).query({ month });
    expect(res.body.data.dates).toEqual([`${month}-10`, `${month}-11`]);
    expect((await request(app).get(`/api/packages/${villa._id}/booked-dates`).query({ month: 'bad' })).status).toBe(400);
  });
});

describe('GET /api/packages/recommended', () => {
  it('suggests a package from the same category and refuses other roles', async () => {
    const other = await Destination.create({
      name: 'Jodhpur', slug: 'jodhpur', state: 'Rajasthan', category: 'heritage', bestTimeToVisit: 'October to March',
      description: 'The blue city below Mehrangarh fort.',
    });
    const jodhpur = await Package.create({
      title: 'Blue city stay', type: 'stay', priceUnit: 'per night', price: 4900, capacity: 2, avgRating: 4.6, reviewCount: 3,
      description: 'A small guesthouse inside the old blue city lanes.', provider: host._id, destination: other._id, status: 'published',
    });
    const cookie = await loginAs('traveller', { email: 'asha@example.com' });
    const asha = await User.findOne({ email: 'asha@example.com' });
    await Booking.create({
      bookingRef: 'SF-2026-000002', startDate: new Date(Date.now() - 9 * 86400000), endDate: new Date(Date.now() - 7 * 86400000), guests: 2,
      unitPrice: 8400, totalAmount: 16800, status: 'completed', traveller: asha._id, package: villa._id, provider: host._id,
    });
    const res = await request(app).get('/api/packages/recommended').set('Cookie', cookie);
    expect(res.status).toBe(200);
    expect(res.body.data.packages.map((p) => p._id)).toEqual([String(jodhpur._id)]);
    const hostCookie = (await request(app).post('/api/auth/login').send({ email: 'host@example.com', password: 'password123' })).headers['set-cookie'];
    expect((await request(app).get('/api/packages/recommended').set('Cookie', hostCookie)).status).toBe(403);
  });
});

describe('mock payment mode', () => {
  const payFor = async (cookie, bookingId, body) => request(app).post('/api/payments/verify').set('Cookie', cookie).send({ bookingId, ...body });
  let saved;

  beforeEach(() => {
    saved = { ...env.razorpay };
    env.razorpay.keyId = undefined;
  });
  afterEach(() => Object.assign(env.razorpay, saved));

  it('marks a booking paid or failed without Razorpay', async () => {
    const cookie = await loginAs('traveller', { email: 'asha@example.com' });
    const created = await request(app).post('/api/bookings').set('Cookie', cookie)
      .send({ package: villa._id.toString(), startDate: iso(10), endDate: iso(12), guests: 2 });
    const id = created.body.data.booking._id;

    const order = await request(app).post('/api/payments/order').set('Cookie', cookie).send({ bookingId: id });
    expect(order.body.data.order.mode).toBe('mock');
    expect((await payFor(cookie, id, { failed: true })).body.data.booking.paymentStatus).toBe('failed');
    expect((await payFor(cookie, id, { mock: true })).body.data.booking.paymentStatus).toBe('paid');
  });

  it('does not accept a mock payment when Razorpay is configured', async () => {
    Object.assign(env.razorpay, saved);
    const cookie = await loginAs('traveller', { email: 'asha@example.com' });
    const created = await request(app).post('/api/bookings').set('Cookie', cookie)
      .send({ package: villa._id.toString(), startDate: iso(10), endDate: iso(12), guests: 2 });
    expect((await payFor(cookie, created.body.data.booking._id, { mock: true })).status).toBe(400);
  });
});

describe('revenue stats', () => {
  it('gives the provider revenue by month and bookings by status', async () => {
    const traveller = await User.create({ name: 'Asha', email: 'a@example.com', password: 'password123', role: 'traveller' });
    const make = (ref, status, paymentStatus, from, to, total) =>
      Booking.create({
        bookingRef: ref, startDate: new Date(Date.now() + from * 86400000), endDate: new Date(Date.now() + to * 86400000), guests: 2,
        unitPrice: 5000, totalAmount: total, status, paymentStatus, traveller: traveller._id, package: villa._id, provider: host._id,
      });
    await make('SF-2026-000010', 'completed', 'paid', 0, 2, 10000);
    await make('SF-2026-000011', 'cancelled', 'refunded', 20, 22, 6000);
    const hostCookie = (await request(app).post('/api/auth/login').send({ email: 'host@example.com', password: 'password123' })).headers['set-cookie'];

    const res = await request(app).get('/api/bookings/provider/stats').set('Cookie', hostCookie);
    expect(res.status).toBe(200);
    const { revenueByMonth, bookingsByStatus, cancellationRate, averageBooking } = res.body.data;
    expect(revenueByMonth).toHaveLength(10);
    expect(revenueByMonth.reduce((sum, m) => sum + m.revenue, 0)).toBe(10000);
    expect(bookingsByStatus.find((s) => s.status === 'cancelled').count).toBe(1);
    expect(cancellationRate).toBe(50);
    expect(averageBooking).toBe(10000);

    const travellerCookie = await loginAs('traveller', { email: 'other@example.com' });
    expect((await request(app).get('/api/bookings/provider/stats').set('Cookie', travellerCookie)).status).toBe(403);
  });

  it('adds revenue and status counts to the admin stats and serves public stats', async () => {
    const adminCookie = await loginAs('admin', { email: 'boss@example.com' });
    const res = await request(app).get('/api/admin/stats').set('Cookie', adminCookie);
    expect(res.body.data.revenueByMonth).toHaveLength(10);
    expect(res.body.data.bookingsByStatus).toHaveLength(5);
    const pub = await request(app).get('/api/stats');
    expect(pub.body.data).toMatchObject({ packages: 1, destinations: 1, providers: 1 });
  });
});

describe('date filter on the packages list', () => {
  it('hides packages that are full for the dates and keeps the rest', async () => {
    const other = await Package.create({
      title: 'Garden room', type: 'stay', priceUnit: 'per night', price: 3000, capacity: 2,
      description: 'A quiet garden room near the old city market.', provider: host._id, destination: destination._id, status: 'published',
    });
    const traveller = await User.create({ name: 'Asha', email: 'a@example.com', password: 'password123', role: 'traveller' });
    await Booking.create({
      bookingRef: 'SF-2026-000020', startDate: new Date(`${iso(10)}T00:00:00.000Z`), endDate: new Date(`${iso(13)}T00:00:00.000Z`), guests: 4,
      unitPrice: 8400, totalAmount: 25200, status: 'confirmed', traveller: traveller._id, package: villa._id, provider: host._id,
    });
    const titles = (q) => request(app).get('/api/packages').query(q).then((r) => r.body.data.packages.map((p) => p.title));
    expect(await titles({ startDate: iso(11), endDate: iso(12) })).toEqual([other.title]);
    expect((await titles({ startDate: iso(20), endDate: iso(22) })).sort()).toEqual(['Garden room', 'Lakeside haveli suite']);
    expect(await titles({ startDate: iso(13), endDate: iso(15) })).toHaveLength(2);
    expect((await request(app).get('/api/packages').query({ startDate: iso(12), endDate: iso(10) })).status).toBe(400);
  });
});

describe('instant booking and free cancellation', () => {
  let count = 0;
  const setup = async (flags) => {
    await Package.updateOne({ _id: villa._id }, { $set: flags });
    count += 1;
    const cookie = await loginAs('traveller', { email: `guest${count}@example.com` });
    const created = await request(app).post('/api/bookings').set('Cookie', cookie)
      .send({ package: villa._id.toString(), startDate: iso(10), endDate: iso(12), guests: 2 });
    return { cookie, id: created.body.data.booking._id };
  };
  const payMock = (cookie, bookingId) => request(app).post('/api/payments/verify').set('Cookie', cookie).send({ bookingId, mock: true });
  let saved;
  beforeEach(() => {
    saved = { ...env.razorpay };
    env.razorpay.keyId = undefined;
  });
  afterEach(() => Object.assign(env.razorpay, saved));

  it('confirms the booking by system once an instant booking is paid', async () => {
    const { cookie, id } = await setup({ instantBooking: true });
    const res = await payMock(cookie, id);
    expect(res.body.data.booking.status).toBe('confirmed');
    expect(res.body.data.booking.statusHistory.map((h) => [h.status, Boolean(h.bySystem)])).toEqual([['pending', false], ['confirmed', true]]);
  });

  it('leaves a normal booking pending after payment', async () => {
    const { cookie, id } = await setup({ instantBooking: false });
    expect((await payMock(cookie, id)).body.data.booking.status).toBe('pending');
  });

  it('refunds a paid cancel only when the package has free cancellation', async () => {
    const free = await setup({ freeCancellation: true });
    await payMock(free.cookie, free.id);
    const refunded = await request(app).patch(`/api/bookings/${free.id}/cancel`).set('Cookie', free.cookie).send({});
    expect(refunded.body.data.booking).toMatchObject({ status: 'cancelled', paymentStatus: 'refunded' });

    const strict = await setup({ freeCancellation: false });
    await payMock(strict.cookie, strict.id);
    const kept = await request(app).patch(`/api/bookings/${strict.id}/cancel`).set('Cookie', strict.cookie).send({});
    expect(kept.body.data.booking).toMatchObject({ status: 'cancelled', paymentStatus: 'paid' });
  });
});
