const request = require('supertest');
const mongoose = require('mongoose');
const { app, loginAs } = require('./helpers');
const Destination = require('../src/models/Destination');
const Package = require('../src/models/Package');
const Booking = require('../src/models/Booking');
const User = require('../src/models/User');

let destination;
let host;
let hostCookie;
let villa;
let paragliding;
let twoDayTour;

const iso = (days) => new Date(Date.now() + days * 86400000).toISOString().slice(0, 10);

beforeEach(async () => {
  destination = await Destination.create({
    name: 'Goa', slug: 'goa', state: 'Goa', category: 'beach', bestTimeToVisit: 'November to February',
    description: 'Beaches, old churches and relaxed food shacks along the Arabian Sea coast.',
  });
  hostCookie = await loginAs('provider', { email: 'host@example.com' });
  host = await User.findOne({ email: 'host@example.com' });
  const base = {
    description: 'A comfortable place with everything you need for the trip.',
    provider: host._id,
    destination: destination._id,
    status: 'published',
  };
  villa = await Package.create({ ...base, title: 'Ocean View Villa', type: 'stay', priceUnit: 'per night', price: 4200, capacity: 4 });
  paragliding = await Package.create({ ...base, title: 'Solang Paragliding', type: 'activity', priceUnit: 'per person', price: 2500, capacity: 6, durationDays: 1 });
  twoDayTour = await Package.create({ ...base, title: 'Old Goa weekend', type: 'tour', priceUnit: 'per person', price: 3000, capacity: 8, durationDays: 2 });
});

const traveller = (n = 'a') => loginAs('traveller', { email: `${n}@example.com` });
const book = (cookie, overrides = {}) =>
  request(app)
    .post('/api/bookings')
    .set('Cookie', cookie)
    .send({ package: villa._id.toString(), startDate: iso(10), endDate: iso(13), guests: 2, ...overrides });

const payAndSet = async (id, changes = {}) => Booking.updateOne({ _id: id }, { $set: { paymentStatus: 'paid', ...changes } });
const patchStatus = (cookie, id, body) => request(app).patch(`/api/bookings/${id}/status`).set('Cookie', cookie).send(body);

describe('POST /api/bookings', () => {
  it('creates a pending, unpaid booking with a reference, copied price and history', async () => {
    const res = await book(await traveller());
    expect(res.status).toBe(201);
    const booking = res.body.data.booking;
    expect(booking.bookingRef).toMatch(/^SF-\d{4}-\d{6}$/);
    expect(booking).toMatchObject({ status: 'pending', paymentStatus: 'unpaid', unitPrice: 4200, totalAmount: 12600, guests: 2 });
    expect(booking.provider).toBe(host._id.toString());
    expect(booking.statusHistory).toHaveLength(1);
    expect(booking.statusHistory[0].status).toBe('pending');
  });

  it('copies the price at booking time, so later price changes do not touch it', async () => {
    const res = await book(await traveller());
    await Package.updateOne({ _id: villa._id }, { $set: { price: 9000 } });
    const stored = await Booking.findById(res.body.data.booking._id);
    expect(stored.unitPrice).toBe(4200);
    expect(stored.totalAmount).toBe(12600);
  });

  it('prices activities per person and allows a one-day activity', async () => {
    const res = await book(await traveller(), { package: paragliding._id.toString(), startDate: iso(5), endDate: iso(5), guests: 3 });
    expect(res.status).toBe(201);
    expect(res.body.data.booking.totalAmount).toBe(7500);
  });

  it('needs the end date to match the duration for tours', async () => {
    const cookie = await traveller();
    const ok = await book(cookie, { package: twoDayTour._id.toString(), startDate: iso(5), endDate: iso(6), guests: 2 });
    expect(ok.status).toBe(201);
    const bad = await book(cookie, { package: twoDayTour._id.toString(), startDate: iso(20), endDate: iso(20), guests: 2 });
    expect(bad.status).toBe(400);
  });

  it('returns 401 without a login and 403 for a provider and an admin', async () => {
    expect((await request(app).post('/api/bookings').send({})).status).toBe(401);
    expect((await book(hostCookie)).status).toBe(403);
    expect((await book(await loginAs('admin'))).status).toBe(403);
  });

  it('returns 400 for a past start date, a bad range, bad guests and a missing field', async () => {
    const cookie = await traveller();
    const past = await book(cookie, { startDate: iso(-2), endDate: iso(2) });
    expect(past.status).toBe(400);
    expect(past.body.message).toBe('Start date cannot be in the past');
    expect((await book(cookie, { startDate: iso(10), endDate: iso(10) })).status).toBe(400);
    expect((await book(cookie, { startDate: iso(10), endDate: iso(8) })).status).toBe(400);
    expect((await book(cookie, { guests: 0 })).status).toBe(400);
    expect((await book(cookie, { endDate: undefined })).status).toBe(400);
    const tooMany = await book(cookie, { guests: 5 });
    expect(tooMany.status).toBe(400);
    expect(tooMany.body.message).toContain('at most 4');
  });

  it('allows a booking that starts today', async () => {
    const res = await book(await traveller(), { startDate: iso(0), endDate: iso(2) });
    expect(res.status).toBe(201);
  });

  it('returns 400 for a package that is not published or whose host is deactivated', async () => {
    const cookie = await traveller();
    await Package.updateOne({ _id: villa._id }, { $set: { status: 'paused' } });
    expect((await book(cookie)).status).toBe(400);
    await Package.updateOne({ _id: villa._id }, { $set: { status: 'published' } });
    await User.updateOne({ _id: host._id }, { $set: { isActive: false } });
    expect((await book(cookie)).status).toBe(400);
  });

  it('returns 404 for an unknown package and 400 for a bad id', async () => {
    const cookie = await traveller();
    expect((await book(cookie, { package: new mongoose.Types.ObjectId().toString() })).status).toBe(404);
    expect((await book(cookie, { package: 'nope' })).status).toBe(400);
  });

  it('returns 409 "Selected dates are not available" when capacity would be passed', async () => {
    const a = await traveller('a');
    const b = await traveller('b');
    expect((await book(a, { guests: 3 })).status).toBe(201);
    const over = await book(b, { guests: 2, startDate: iso(11), endDate: iso(12) });
    expect(over.status).toBe(409);
    expect(over.body.message).toBe('Selected dates are not available');
    expect((await book(b, { guests: 1, startDate: iso(11), endDate: iso(12) })).status).toBe(201);
  });

  it('counts confirmed bookings but not cancelled or rejected ones', async () => {
    const a = await traveller('a');
    const b = await traveller('b');
    const first = await book(a, { guests: 4 });
    expect((await book(b, { guests: 1 })).status).toBe(409);
    await request(app).patch(`/api/bookings/${first.body.data.booking._id}/cancel`).set('Cookie', a).send({});
    expect((await book(b, { guests: 1 })).status).toBe(201);
  });

  it('allows back to back stays where one checks out the day the next checks in', async () => {
    const a = await traveller('a');
    const b = await traveller('b');
    await book(a, { guests: 4, startDate: iso(10), endDate: iso(13) });
    expect((await book(b, { guests: 4, startDate: iso(13), endDate: iso(15) })).status).toBe(201);
  });

  it('returns 409 for the same traveller booking the same package on overlapping dates', async () => {
    const cookie = await traveller();
    await book(cookie, { guests: 1 });
    const again = await book(cookie, { guests: 1, startDate: iso(12), endDate: iso(14) });
    expect(again.status).toBe(409);
    expect(again.body.message).toBe('You already have a booking for these dates');
  });
});

describe('GET bookings', () => {
  it('lists only the own bookings for a traveller, newest first, with paging and a status filter', async () => {
    const a = await traveller('a');
    const b = await traveller('b');
    await book(a, { startDate: iso(10), endDate: iso(12) });
    const second = await book(a, { startDate: iso(20), endDate: iso(22) });
    await book(b, { startDate: iso(30), endDate: iso(32), guests: 1 });
    await Booking.updateOne({ _id: second.body.data.booking._id }, { $set: { status: 'rejected' } });

    const all = await request(app).get('/api/bookings/mine').set('Cookie', a);
    expect(all.body.data.bookings[0].reviewed).toBe(false);
    expect(all.body.data.bookings).toHaveLength(2);
    expect(all.body.data.bookings[0].package.title).toBe('Ocean View Villa');
    const rejected = await request(app).get('/api/bookings/mine?status=rejected').set('Cookie', a);
    expect(rejected.body.data.bookings).toHaveLength(1);
    const page = await request(app).get('/api/bookings/mine?limit=1&page=2').set('Cookie', a);
    expect(page.body.data.pagination).toMatchObject({ total: 2, pages: 2 });
    expect((await request(app).get('/api/bookings/mine?status=nope').set('Cookie', a)).status).toBe(400);
  });

  it('lists only bookings for the provider own packages', async () => {
    const otherHostCookie = await loginAs('provider', { email: 'other@example.com' });
    const other = await User.findOne({ email: 'other@example.com' });
    const theirs = await Package.create({
      title: 'Their hut', type: 'stay', priceUnit: 'per night', price: 1000, capacity: 2, description: 'A simple hut near the beach, quiet and clean.',
      provider: other._id, destination: destination._id, status: 'published',
    });
    const a = await traveller();
    await book(a);
    await book(a, { package: theirs._id.toString(), guests: 1 });
    const mine = await request(app).get('/api/bookings/provider').set('Cookie', hostCookie);
    expect(mine.body.data.bookings).toHaveLength(1);
    expect(mine.body.data.bookings[0].package.title).toBe('Ocean View Villa');
    expect(mine.body.data.bookings[0].traveller.name).toBe('traveller');
    const theirList = await request(app).get('/api/bookings/provider').set('Cookie', otherHostCookie);
    expect(theirList.body.data.bookings).toHaveLength(1);
    expect(mine.body.data.summary).toMatchObject({ total: 1, pending: 0, earnings: 0 });
  });

  it('returns 401 and 403 for the wrong role on the list routes', async () => {
    expect((await request(app).get('/api/bookings/mine')).status).toBe(401);
    expect((await request(app).get('/api/bookings/mine').set('Cookie', hostCookie)).status).toBe(403);
    expect((await request(app).get('/api/bookings/provider').set('Cookie', await traveller())).status).toBe(403);
    expect((await request(app).get('/api/bookings/provider')).status).toBe(401);
  });

  it('shows a booking to its traveller, its provider and an admin, and refuses others', async () => {
    const a = await traveller('a');
    const created = await book(a);
    const url = `/api/bookings/${created.body.data.booking._id}`;
    const asTraveller = await request(app).get(url).set('Cookie', a);
    expect(asTraveller.status).toBe(200);
    expect(asTraveller.body.data.booking.statusHistory[0].by.name).toBe('traveller');
    expect((await request(app).get(url).set('Cookie', hostCookie)).status).toBe(200);
    expect((await request(app).get(url).set('Cookie', await loginAs('admin'))).status).toBe(200);
    expect((await request(app).get(url).set('Cookie', await traveller('b'))).status).toBe(403);
    expect((await request(app).get(url).set('Cookie', await loginAs('provider', { email: 'other@example.com' }))).status).toBe(403);
    expect((await request(app).get(url)).status).toBe(401);
    expect((await request(app).get(`/api/bookings/${new mongoose.Types.ObjectId()}`).set('Cookie', a)).status).toBe(404);
    expect((await request(app).get('/api/bookings/nope').set('Cookie', a)).status).toBe(400);
  });
});

describe('PATCH /api/bookings/:id/status', () => {
  const makeBooking = async () => {
    const cookie = await traveller();
    const res = await book(cookie);
    return { cookie, id: res.body.data.booking._id };
  };

  it('does not confirm a booking that is not paid', async () => {
    const { id } = await makeBooking();
    const res = await patchStatus(hostCookie, id, { status: 'confirmed' });
    expect(res.status).toBe(400);
    expect(res.body.message).toBe('The traveller has not paid yet');
  });

  it('lets the provider confirm a paid booking and records the history', async () => {
    const { id } = await makeBooking();
    await payAndSet(id);
    const res = await patchStatus(hostCookie, id, { status: 'confirmed' });
    expect(res.status).toBe(200);
    expect(res.body.data.booking.status).toBe('confirmed');
    expect(res.body.data.booking.statusHistory.map((h) => h.status)).toEqual(['pending', 'confirmed']);
  });

  it('lets an admin confirm any booking', async () => {
    const { id } = await makeBooking();
    await payAndSet(id);
    expect((await patchStatus(await loginAs('admin'), id, { status: 'confirmed' })).status).toBe(200);
  });

  it('needs a reason to reject, and refunds a paid booking', async () => {
    const { id } = await makeBooking();
    await payAndSet(id);
    expect((await patchStatus(hostCookie, id, { status: 'rejected' })).status).toBe(400);
    const res = await patchStatus(hostCookie, id, { status: 'rejected', reason: 'Villa is closed for repairs' });
    expect(res.status).toBe(200);
    expect(res.body.data.booking).toMatchObject({ status: 'rejected', paymentStatus: 'refunded', cancelReason: 'Villa is closed for repairs' });
  });

  it('completes a confirmed booking only after its end date', async () => {
    const { id } = await makeBooking();
    await payAndSet(id, { status: 'confirmed' });
    const early = await patchStatus(hostCookie, id, { status: 'completed' });
    expect(early.status).toBe(400);
    expect(early.body.message).toBe('A booking can be completed only after its end date');
    await Booking.updateOne({ _id: id }, { $set: { startDate: new Date(Date.now() - 6 * 86400000), endDate: new Date(Date.now() - 3 * 86400000) } });
    const res = await patchStatus(hostCookie, id, { status: 'completed' });
    expect(res.status).toBe(200);
    expect(res.body.data.booking.status).toBe('completed');
  });

  it('returns 400 "Invalid status change" for every move the table does not allow', async () => {
    const { id } = await makeBooking();
    expect((await patchStatus(hostCookie, id, { status: 'completed' })).body.message).toBe('Invalid status change');
    expect((await patchStatus(hostCookie, id, { status: 'cancelled' })).status).toBe(400);
    expect((await patchStatus(hostCookie, id, { status: 'pending' })).status).toBe(400);

    await payAndSet(id, { status: 'confirmed' });
    const confirmedToRejected = await patchStatus(hostCookie, id, { status: 'rejected', reason: 'Changed my mind' });
    expect(confirmedToRejected.status).toBe(400);
    expect(confirmedToRejected.body.message).toBe('Invalid status change');
    expect((await patchStatus(hostCookie, id, { status: 'confirmed' })).body.message).toBe('Invalid status change');

    for (const final of ['rejected', 'cancelled', 'completed']) {
      await Booking.updateOne({ _id: id }, { $set: { status: final } });
      const res = await patchStatus(hostCookie, id, { status: 'confirmed' });
      expect(res.status).toBe(400);
      expect(res.body.message).toBe('Invalid status change');
    }
  });

  it('returns 401, 403 (traveller), 403 (other provider), 404 and 400', async () => {
    const { cookie, id } = await makeBooking();
    expect((await request(app).patch(`/api/bookings/${id}/status`).send({ status: 'confirmed' })).status).toBe(401);
    expect((await patchStatus(cookie, id, { status: 'confirmed' })).status).toBe(403);
    const other = await loginAs('provider', { email: 'other@example.com' });
    const notOwner = await patchStatus(other, id, { status: 'confirmed' });
    expect(notOwner.status).toBe(403);
    expect((await patchStatus(hostCookie, new mongoose.Types.ObjectId().toString(), { status: 'confirmed' })).status).toBe(404);
    expect((await patchStatus(hostCookie, id, {})).status).toBe(400);
    expect((await patchStatus(hostCookie, 'nope', { status: 'confirmed' })).status).toBe(400);
    expect((await Booking.findById(id)).status).toBe('pending');
  });
});

describe('PATCH /api/bookings/:id/cancel', () => {
  const cancel = (cookie, id, body = {}) => request(app).patch(`/api/bookings/${id}/cancel`).set('Cookie', cookie).send(body);

  it('lets the traveller cancel a pending booking before the start date', async () => {
    const cookie = await traveller();
    const created = await book(cookie);
    const res = await cancel(cookie, created.body.data.booking._id, { reason: 'Plans changed' });
    expect(res.status).toBe(200);
    expect(res.body.data.booking).toMatchObject({ status: 'cancelled', paymentStatus: 'unpaid', cancelReason: 'Plans changed' });
    expect(res.body.data.booking.statusHistory.map((h) => h.status)).toEqual(['pending', 'cancelled']);
  });

  it('refunds a paid and confirmed booking when the package has free cancellation', async () => {
    await Package.updateOne({ _id: villa._id }, { $set: { freeCancellation: true } });
    const cookie = await traveller();
    const created = await book(cookie);
    await payAndSet(created.body.data.booking._id, { status: 'confirmed' });
    const res = await cancel(cookie, created.body.data.booking._id);
    expect(res.body.data.booking).toMatchObject({ status: 'cancelled', paymentStatus: 'refunded' });
  });

  it('refuses to cancel on or after the start date', async () => {
    const cookie = await traveller();
    const created = await book(cookie, { startDate: iso(0), endDate: iso(2) });
    const res = await cancel(cookie, created.body.data.booking._id);
    expect(res.status).toBe(400);
    expect(res.body.message).toBe('A booking can be cancelled only before its start date');
  });

  it('refuses to cancel a booking that is already rejected, cancelled or completed', async () => {
    const cookie = await traveller();
    const created = await book(cookie);
    const id = created.body.data.booking._id;
    for (const final of ['rejected', 'cancelled', 'completed']) {
      await Booking.updateOne({ _id: id }, { $set: { status: final } });
      const res = await cancel(cookie, id);
      expect(res.status).toBe(400);
      expect(res.body.message).toBe('Invalid status change');
    }
  });

  it('returns 401, 403 (other traveller), 403 (provider), 404 and 400', async () => {
    const cookie = await traveller();
    const created = await book(cookie);
    const id = created.body.data.booking._id;
    expect((await request(app).patch(`/api/bookings/${id}/cancel`).send({})).status).toBe(401);
    expect((await cancel(await traveller('b'), id)).status).toBe(403);
    expect((await cancel(hostCookie, id)).status).toBe(403);
    expect((await cancel(cookie, new mongoose.Types.ObjectId().toString())).status).toBe(404);
    expect((await cancel(cookie, id, { reason: 'x'.repeat(400) })).status).toBe(400);
    expect((await Booking.findById(id)).status).toBe('pending');
  });
});

describe('GET /api/packages/:id/availability', () => {
  const check = (id, query) => request(app).get(`/api/packages/${id}/availability`).query(query);

  it('says available when there is room, without a login', async () => {
    const res = await check(villa._id, { startDate: iso(10), endDate: iso(13), guests: 2 });
    expect(res.status).toBe(200);
    expect(res.body.data).toEqual({ available: true, message: 'Available for your dates' });
  });

  it('says not available when the capacity would be passed', async () => {
    await book(await traveller(), { guests: 3 });
    const res = await check(villa._id, { startDate: iso(11), endDate: iso(12), guests: 2 });
    expect(res.status).toBe(200);
    expect(res.body.data).toEqual({ available: false, message: 'Selected dates are not available' });
  });

  it('says not available for past dates and too many guests', async () => {
    expect((await check(villa._id, { startDate: iso(-3), endDate: iso(-1), guests: 2 })).body.data.available).toBe(false);
    const many = await check(villa._id, { startDate: iso(10), endDate: iso(12), guests: 9 });
    expect(many.body.data.available).toBe(false);
    expect(many.body.data.message).toMatch(/at most 4/);
  });

  it('ignores cancelled bookings', async () => {
    const created = await book(await traveller(), { guests: 4 });
    await Booking.updateOne({ _id: created.body.data.booking._id }, { status: 'cancelled' });
    expect((await check(villa._id, { startDate: iso(10), endDate: iso(13), guests: 4 })).body.data.available).toBe(true);
  });

  it('returns 400 for missing or bad values, 404 for an unknown or unpublished package', async () => {
    expect((await check(villa._id, { startDate: iso(10) })).status).toBe(400);
    expect((await check(villa._id, { startDate: 'x', endDate: iso(12), guests: 2 })).status).toBe(400);
    expect((await check('64b000000000000000000000', { startDate: iso(10), endDate: iso(12), guests: 2 })).status).toBe(404);
    await Package.updateOne({ _id: villa._id }, { status: 'paused' });
    expect((await check(villa._id, { startDate: iso(10), endDate: iso(12), guests: 2 })).status).toBe(404);
  });
});

describe('special requests', () => {
  it('saves them on the booking', async () => {
    const res = await book(await traveller(), { specialRequests: 'Early check-in if possible' });
    expect(res.status).toBe(201);
    expect(res.body.data.booking.specialRequests).toBe('Early check-in if possible');
  });

  it('is optional', async () => {
    const res = await book(await traveller());
    expect(res.body.data.booking.specialRequests).toBeUndefined();
  });

  it('returns 400 above 300 characters', async () => {
    const res = await book(await traveller(), { specialRequests: 'x'.repeat(301) });
    expect(res.status).toBe(400);
  });
});
