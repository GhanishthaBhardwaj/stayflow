const request = require('supertest');
const { app, loginAs } = require('./helpers');
const Destination = require('../src/models/Destination');
const Package = require('../src/models/Package');
const Booking = require('../src/models/Booking');
const User = require('../src/models/User');

const day = (n) => new Date(Date.now() + n * 86400000);

let pkg;
let cookie;
let traveller;
let completed;
let pending;

const makeBooking = (status, from, to, who = traveller) =>
  Booking.create({
    bookingRef: `SF-T-${Math.random().toString(36).slice(2, 8)}`,
    startDate: day(from), endDate: day(to), guests: 2, unitPrice: 4200, totalAmount: 8400,
    status, paymentStatus: 'paid', traveller: who._id, package: pkg._id, provider: pkg.provider,
  });

beforeEach(async () => {
  const destination = await Destination.create({
    name: 'Goa', slug: 'goa', state: 'Goa', category: 'beach', bestTimeToVisit: 'November to February',
    description: 'Beaches, old churches and relaxed food shacks along the Arabian Sea coast.',
  });
  const host = await User.create({ name: 'Host', email: 'host@example.com', password: 'password123', role: 'provider' });
  pkg = await Package.create({
    title: 'Ocean View Villa', type: 'stay', priceUnit: 'per night', price: 4200, capacity: 4, status: 'published',
    description: 'A beachfront villa with a private pool and a sea-view deck.', provider: host._id, destination: destination._id,
  });
  cookie = await loginAs('traveller', { email: 'a@example.com' });
  traveller = await User.findOne({ email: 'a@example.com' });
  completed = await makeBooking('completed', -10, -7);
  pending = await makeBooking('pending', 10, 12);
});

const post = (body, c = cookie) => request(app).post('/api/reviews').set('Cookie', c).send(body);

describe('POST /api/reviews', () => {
  it('adds a review for a completed booking and updates the package rating', async () => {
    const res = await post({ booking: completed._id.toString(), rating: 4, comment: 'Quiet and clean' });
    expect(res.status).toBe(201);
    const updated = await Package.findById(pkg._id);
    expect(updated.avgRating).toBe(4);
    expect(updated.reviewCount).toBe(1);
  });

  it('averages ratings across reviews', async () => {
    await post({ booking: completed._id.toString(), rating: 5 });
    const other = await loginAs('traveller', { email: 'b@example.com' });
    const second = await makeBooking('completed', -20, -18, await User.findOne({ email: 'b@example.com' }));
    await post({ booking: second._id.toString(), rating: 4 }, other);
    const updated = await Package.findById(pkg._id);
    expect(updated.avgRating).toBe(4.5);
    expect(updated.reviewCount).toBe(2);
  });

  it('returns 401 without a login', async () => {
    const res = await request(app).post('/api/reviews').send({ booking: completed._id.toString(), rating: 5 });
    expect(res.status).toBe(401);
  });

  it('returns 403 for a provider', async () => {
    const provider = await loginAs('provider');
    expect((await post({ booking: completed._id.toString(), rating: 5 }, provider)).status).toBe(403);
  });

  it('returns 403 for a traveller who does not own the booking', async () => {
    const other = await loginAs('traveller', { email: 'b@example.com' });
    expect((await post({ booking: completed._id.toString(), rating: 5 }, other)).status).toBe(403);
  });

  it('returns 400 when the booking is not completed', async () => {
    const res = await post({ booking: pending._id.toString(), rating: 5 });
    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/completed/);
  });

  it('returns 400 for a rating outside 1 to 5', async () => {
    expect((await post({ booking: completed._id.toString(), rating: 6 })).status).toBe(400);
    expect((await post({ booking: completed._id.toString(), rating: 0 })).status).toBe(400);
  });

  it('returns 404 for an unknown booking', async () => {
    expect((await post({ booking: '64b000000000000000000000', rating: 5 })).status).toBe(404);
  });

  it('returns 409 for a second review of the same booking', async () => {
    await post({ booking: completed._id.toString(), rating: 5 });
    expect((await post({ booking: completed._id.toString(), rating: 3 })).status).toBe(409);
  });
});

describe('DELETE /api/reviews/:id', () => {
  let reviewId;
  beforeEach(async () => {
    reviewId = (await post({ booking: completed._id.toString(), rating: 2 })).body.data.review._id;
  });

  it('lets the owner delete and recalculates the rating', async () => {
    const res = await request(app).delete(`/api/reviews/${reviewId}`).set('Cookie', cookie);
    expect(res.status).toBe(200);
    const updated = await Package.findById(pkg._id);
    expect(updated.avgRating).toBe(0);
    expect(updated.reviewCount).toBe(0);
  });

  it('lets an admin delete', async () => {
    const admin = await loginAs('admin');
    expect((await request(app).delete(`/api/reviews/${reviewId}`).set('Cookie', admin)).status).toBe(200);
  });

  it('returns 401 without a login', async () => {
    expect((await request(app).delete(`/api/reviews/${reviewId}`)).status).toBe(401);
  });

  it('returns 403 for another user', async () => {
    const other = await loginAs('traveller', { email: 'b@example.com' });
    expect((await request(app).delete(`/api/reviews/${reviewId}`).set('Cookie', other)).status).toBe(403);
  });

  it('returns 404 for an unknown review', async () => {
    expect((await request(app).delete('/api/reviews/64b000000000000000000000').set('Cookie', cookie)).status).toBe(404);
  });

  it('returns 400 for a malformed id', async () => {
    expect((await request(app).delete('/api/reviews/nope').set('Cookie', cookie)).status).toBe(400);
  });
});

describe('reviews on the package page', () => {
  it('lists visible reviews with the reviewer name and drops hidden ones', async () => {
    const reviewId = (await post({ booking: completed._id.toString(), rating: 5, comment: 'Lovely' })).body.data.review._id;
    let res = await request(app).get(`/api/packages/${pkg._id}`);
    expect(res.body.data.reviews).toHaveLength(1);
    expect(res.body.data.reviews[0].user.name).toBe('traveller');

    const admin = await loginAs('admin');
    await request(app).patch(`/api/admin/reviews/${reviewId}/hide`).set('Cookie', admin).send({});
    res = await request(app).get(`/api/packages/${pkg._id}`);
    expect(res.body.data.reviews).toHaveLength(0);
    expect(res.body.data.package.reviewCount).toBe(0);
  });
});
