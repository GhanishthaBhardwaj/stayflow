const request = require('supertest');
const { app, loginAs } = require('./helpers');
const Destination = require('../src/models/Destination');
const Package = require('../src/models/Package');
const User = require('../src/models/User');

let pkg;
let destination;
let cookie;

beforeEach(async () => {
  destination = await Destination.create({
    name: 'Goa', slug: 'goa', state: 'Goa', category: 'beach', bestTimeToVisit: 'November to February',
    description: 'Beaches, old churches and relaxed food shacks along the Arabian Sea coast.',
  });
  const host = await User.create({ name: 'Host', email: 'host@example.com', password: 'password123', role: 'provider' });
  pkg = await Package.create({
    title: 'Ocean View Villa', type: 'stay', priceUnit: 'per night', price: 4200, capacity: 4, status: 'published',
    description: 'A beachfront villa with a private pool and a sea-view deck.', provider: host._id, destination: destination._id,
  });
  cookie = await loginAs('traveller');
});

const add = (body, c = cookie) => request(app).post('/api/wishlist').set('Cookie', c).send(body);

describe('wishlist', () => {
  it('saves a package and a destination and lists them with details', async () => {
    expect((await add({ itemType: 'package', item: pkg._id.toString() })).status).toBe(201);
    expect((await add({ itemType: 'destination', item: destination._id.toString() })).status).toBe(201);
    const res = await request(app).get('/api/wishlist').set('Cookie', cookie);
    expect(res.status).toBe(200);
    expect(res.body.data.wishlist).toHaveLength(2);
    const saved = res.body.data.wishlist.find((e) => e.itemType === 'package');
    expect(saved.item.title).toBe('Ocean View Villa');
    expect(saved.item.destination.name).toBe('Goa');
  });

  it('returns 409 for a duplicate', async () => {
    await add({ itemType: 'package', item: pkg._id.toString() });
    const res = await add({ itemType: 'package', item: pkg._id.toString() });
    expect(res.status).toBe(409);
    expect(res.body.message).toBe('Already in your wishlist');
  });

  it('returns 401 without a login', async () => {
    expect((await request(app).get('/api/wishlist')).status).toBe(401);
    expect((await request(app).post('/api/wishlist').send({ itemType: 'package', item: pkg._id.toString() })).status).toBe(401);
  });

  it('returns 403 for a provider', async () => {
    const provider = await loginAs('provider');
    expect((await request(app).get('/api/wishlist').set('Cookie', provider)).status).toBe(403);
    expect((await add({ itemType: 'package', item: pkg._id.toString() }, provider)).status).toBe(403);
  });

  it('returns 400 for a wrong item type', async () => {
    expect((await add({ itemType: 'trip', item: pkg._id.toString() })).status).toBe(400);
  });

  it('returns 404 for an unknown item', async () => {
    expect((await add({ itemType: 'package', item: '64b000000000000000000000' })).status).toBe(404);
  });

  describe('DELETE /api/wishlist/:id', () => {
    let entryId;
    beforeEach(async () => {
      entryId = (await add({ itemType: 'package', item: pkg._id.toString() })).body.data.entry._id;
    });

    it('removes a saved item', async () => {
      expect((await request(app).delete(`/api/wishlist/${entryId}`).set('Cookie', cookie)).status).toBe(200);
      const res = await request(app).get('/api/wishlist').set('Cookie', cookie);
      expect(res.body.data.wishlist).toHaveLength(0);
    });

    it('returns 401 without a login', async () => {
      expect((await request(app).delete(`/api/wishlist/${entryId}`)).status).toBe(401);
    });

    it('returns 403 for another traveller', async () => {
      const other = await loginAs('traveller', { email: 'b@example.com' });
      expect((await request(app).delete(`/api/wishlist/${entryId}`).set('Cookie', other)).status).toBe(403);
    });

    it('returns 404 for an unknown entry', async () => {
      expect((await request(app).delete('/api/wishlist/64b000000000000000000000').set('Cookie', cookie)).status).toBe(404);
    });
  });
});
