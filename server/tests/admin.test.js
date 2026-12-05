const request = require('supertest');
const { app, loginAs } = require('./helpers');
const Destination = require('../src/models/Destination');
const Package = require('../src/models/Package');
const Booking = require('../src/models/Booking');
const Review = require('../src/models/Review');
const User = require('../src/models/User');

let admin;
let traveller;
let host;
let pkg;
let booking;

beforeEach(async () => {
  admin = await loginAs('admin');
  traveller = await User.create({ name: 'Priya Sharma', email: 'priya@example.com', password: 'password123', role: 'traveller' });
  host = await User.create({ name: 'Coastal Stays', email: 'host@example.com', password: 'password123', role: 'provider' });
  const destination = await Destination.create({
    name: 'Goa', slug: 'goa', state: 'Goa', category: 'beach', bestTimeToVisit: 'November to February',
    description: 'Beaches, old churches and relaxed food shacks along the Arabian Sea coast.',
  });
  pkg = await Package.create({
    title: 'Ocean View Villa', type: 'stay', priceUnit: 'per night', price: 4200, capacity: 4, status: 'published',
    description: 'A beachfront villa with a private pool and a sea-view deck.', provider: host._id, destination: destination._id,
  });
  booking = await Booking.create({
    bookingRef: 'SF-2026-000142', startDate: new Date(Date.now() - 10 * 86400000), endDate: new Date(Date.now() - 7 * 86400000),
    guests: 2, unitPrice: 4200, totalAmount: 12600, status: 'completed', paymentStatus: 'paid',
    traveller: traveller._id, package: pkg._id, provider: host._id,
  });
});

const get = (url, cookie = admin) => request(app).get(url).set('Cookie', cookie);

describe('admin access rules', () => {
  const urls = ['/api/admin/stats', '/api/admin/users', '/api/admin/bookings', '/api/admin/reviews'];

  it.each(urls)('%s returns 401 without a login', async (url) => {
    expect((await request(app).get(url)).status).toBe(401);
  });

  it.each(urls)('%s returns 403 for a traveller and a provider', async (url) => {
    expect((await get(url, await loginAs('traveller', { email: 'x@example.com' }))).status).toBe(403);
    expect((await get(url, await loginAs('provider', { email: 'y@example.com' }))).status).toBe(403);
  });
});

describe('GET /api/admin/stats', () => {
  it('counts users, packages and bookings by status', async () => {
    const res = await get('/api/admin/stats');
    expect(res.status).toBe(200);
    expect(res.body.data.users).toMatchObject({ total: 3, admin: 1, traveller: 1, provider: 1 });
    expect(res.body.data.packages).toMatchObject({ total: 1, published: 1 });
    expect(res.body.data.bookings).toMatchObject({ total: 1, completed: 1, pending: 0 });
    expect(res.body.data.destinations).toBe(1);
  });
});

describe('GET /api/admin/users', () => {
  it('lists, searches and filters by role', async () => {
    expect((await get('/api/admin/users')).body.data.users).toHaveLength(3);
    const found = await get('/api/admin/users?search=priya');
    expect(found.body.data.users).toHaveLength(1);
    expect(found.body.data.users[0].email).toBe('priya@example.com');
    expect((await get('/api/admin/users?role=provider')).body.data.users).toHaveLength(1);
    expect((await get('/api/admin/users?limit=2')).body.data.pagination).toMatchObject({ total: 3, pages: 2 });
  });

  it('never returns password fields', async () => {
    const res = await get('/api/admin/users');
    expect(JSON.stringify(res.body)).not.toMatch(/password/);
  });

  it('returns 400 for an unknown role', async () => {
    expect((await get('/api/admin/users?role=owner')).status).toBe(400);
  });
});

describe('PATCH /api/admin/users/:id/status', () => {
  const patch = (id, body, cookie = admin) => request(app).patch(`/api/admin/users/${id}/status`).set('Cookie', cookie).send(body);

  it('deactivates a user, who then cannot log in, and reactivates them', async () => {
    expect((await patch(traveller._id, { isActive: false })).status).toBe(200);
    const blocked = await request(app).post('/api/auth/login').send({ email: 'priya@example.com', password: 'password123' });
    expect(blocked.status).toBe(403);
    expect(blocked.body.message).toBe('Your account has been deactivated');

    expect((await patch(traveller._id, { isActive: true })).status).toBe(200);
    const ok = await request(app).post('/api/auth/login').send({ email: 'priya@example.com', password: 'password123' });
    expect(ok.status).toBe(200);
  });

  it('cuts off an existing session and hides the provider packages', async () => {
    const login = await request(app).post('/api/auth/login').send({ email: 'priya@example.com', password: 'password123' });
    const cookie = login.headers['set-cookie'];
    await patch(traveller._id, { isActive: false });
    expect((await request(app).get('/api/auth/me').set('Cookie', cookie)).status).toBe(401);

    await patch(host._id, { isActive: false });
    const list = await request(app).get('/api/packages');
    expect(list.body.data.packages).toHaveLength(0);
  });

  it('returns 403 for a traveller', async () => {
    const other = await loginAs('traveller', { email: 'x@example.com' });
    expect((await patch(host._id, { isActive: false }, other)).status).toBe(403);
  });

  it('returns 400 when isActive is missing, and when an admin targets themselves', async () => {
    expect((await patch(traveller._id, {})).status).toBe(400);
    const me = await User.findOne({ email: 'admin@example.com' });
    expect((await patch(me._id, { isActive: false })).status).toBe(400);
  });

  it('returns 404 for an unknown user and 400 for a bad id', async () => {
    expect((await patch('64b000000000000000000000', { isActive: false })).status).toBe(404);
    expect((await patch('nope', { isActive: false })).status).toBe(400);
  });
});

describe('GET /api/admin/bookings', () => {
  it('lists all bookings with names and filters by status and search', async () => {
    const res = await get('/api/admin/bookings');
    expect(res.status).toBe(200);
    expect(res.body.data.bookings[0]).toMatchObject({ bookingRef: 'SF-2026-000142' });
    expect(res.body.data.bookings[0].traveller.name).toBe('Priya Sharma');
    expect((await get('/api/admin/bookings?status=pending')).body.data.bookings).toHaveLength(0);
    expect((await get('/api/admin/bookings?search=priya')).body.data.bookings).toHaveLength(1);
    expect((await get('/api/admin/bookings?status=gone')).status).toBe(400);
  });
});

describe('admin reviews', () => {
  let review;
  beforeEach(async () => {
    review = await Review.create({ rating: 2, comment: 'Noisy at night', user: traveller._id, package: pkg._id, booking: booking._id });
    await Package.findByIdAndUpdate(pkg._id, { avgRating: 2, reviewCount: 1 });
  });

  const hide = (id, body = {}, cookie = admin) => request(app).patch(`/api/admin/reviews/${id}/hide`).set('Cookie', cookie).send(body);

  it('lists reviews', async () => {
    const res = await get('/api/admin/reviews');
    expect(res.body.data.reviews).toHaveLength(1);
    expect(res.body.data.reviews[0].package.title).toBe('Ocean View Villa');
  });

  it('hides a review, recalculates, and can show it again', async () => {
    const res = await hide(review._id);
    expect(res.status).toBe(200);
    expect(res.body.data.review.isHidden).toBe(true);
    expect(await Package.findById(pkg._id)).toMatchObject({ avgRating: 0, reviewCount: 0 });

    await hide(review._id, { isHidden: false });
    expect(await Package.findById(pkg._id)).toMatchObject({ avgRating: 2, reviewCount: 1 });
  });

  it('returns 403 for a traveller, 404 for an unknown review, 400 for a bad id', async () => {
    expect((await hide(review._id, {}, await loginAs('traveller', { email: 'x@example.com' }))).status).toBe(403);
    expect((await hide('64b000000000000000000000')).status).toBe(404);
    expect((await hide('nope')).status).toBe(400);
  });
});
