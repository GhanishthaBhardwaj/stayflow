const request = require('supertest');
const mongoose = require('mongoose');
const { app, loginAs } = require('./helpers');
const Destination = require('../src/models/Destination');
const Package = require('../src/models/Package');
const User = require('../src/models/User');
const Review = require('../src/models/Review');

let destination;

beforeEach(async () => {
  destination = await Destination.create({
    name: 'Goa',
    slug: 'goa',
    state: 'Goa',
    category: 'beach',
    bestTimeToVisit: 'November to February',
    description: 'Beaches, old churches and relaxed food shacks along the Arabian Sea coast.',
  });
});

const body = (overrides = {}) => ({
  title: 'Ocean View Villa',
  type: 'stay',
  description: 'A beachfront villa with a private pool and a sea-view deck.',
  price: 4200,
  inclusions: ['Private pool', 'Breakfast'],
  capacity: 4,
  durationDays: 1,
  imageUrls: ['https://example.com/villa.jpg'],
  destination: destination._id.toString(),
  ...overrides,
});

const makeHost = (overrides = {}) =>
  User.create({ name: 'Host', email: 'host@example.com', password: 'password123', role: 'provider', ...overrides });

const makePackage = (host, overrides = {}) =>
  Package.create({
    title: 'Ocean View Villa',
    type: 'stay',
    priceUnit: 'per night',
    price: 4200,
    capacity: 4,
    description: 'A beachfront villa with a private pool and a sea-view deck.',
    destination: destination._id,
    provider: host._id,
    status: 'published',
    ...overrides,
  });

const providerA = () => loginAs('provider', { email: 'a@example.com' });
const providerB = () => loginAs('provider', { email: 'b@example.com' });
const create = (cookie, overrides) => request(app).post('/api/packages').set('Cookie', cookie).send(body(overrides));

describe('GET /api/packages', () => {
  it('lists only published packages from active providers, no login needed', async () => {
    const host = await makeHost();
    const gone = await makeHost({ email: 'gone@example.com', isActive: false });
    await makePackage(host, { title: 'Visible' });
    await makePackage(host, { title: 'Draft', status: 'draft' });
    await makePackage(host, { title: 'Paused', status: 'paused' });
    await makePackage(gone, { title: 'Deactivated host' });
    const res = await request(app).get('/api/packages');
    expect(res.status).toBe(200);
    expect(res.body.data.packages.map((p) => p.title)).toEqual(['Visible']);
    expect(res.body.data.packages[0].destination.name).toBe('Goa');
  });

  it('filters by type, price range, destination and search', async () => {
    const host = await makeHost();
    const other = await Destination.create({
      name: 'Manali',
      slug: 'manali',
      state: 'Himachal Pradesh',
      category: 'mountain',
      bestTimeToVisit: 'October to June',
      description: 'Snow, pine forests and river valleys in the Himalayan foothills.',
    });
    await makePackage(host, { title: 'Beach hut', price: 1900 });
    await makePackage(host, { title: 'Paragliding', type: 'activity', priceUnit: 'per person', price: 2500, destination: other._id });
    await makePackage(host, { title: 'Pine cabin', price: 3600, destination: other._id });

    const titles = async (q) => (await request(app).get(`/api/packages?${q}`)).body.data.packages.map((p) => p.title).sort();
    expect(await titles('type=activity')).toEqual(['Paragliding']);
    expect(await titles('minPrice=2000&maxPrice=3000')).toEqual(['Paragliding']);
    expect(await titles('destination=manali')).toEqual(['Paragliding', 'Pine cabin']);
    expect(await titles(`destination=${destination._id}`)).toEqual(['Beach hut']);
    expect(await titles('search=cabin')).toEqual(['Pine cabin']);
    expect(await titles('destination=nowhere')).toEqual([]);
  });

  it('filters by guests, minimum rating and destination name in the search', async () => {
    const host = await makeHost();
    await makePackage(host, { title: 'Big villa', capacity: 6, avgRating: 4.6, reviewCount: 3 });
    await makePackage(host, { title: 'Small room', capacity: 2, avgRating: 3.9, reviewCount: 2 });
    const titles = async (q) => (await request(app).get(`/api/packages?${q}`)).body.data.packages.map((p) => p.title).sort();
    expect(await titles('guests=4')).toEqual(['Big villa']);
    expect(await titles('minRating=4.5')).toEqual(['Big villa']);
    expect(await titles('search=goa')).toEqual(['Big villa', 'Small room']);
  });

  it('sorts and paginates', async () => {
    const host = await makeHost();
    await makePackage(host, { title: 'B', price: 3000 });
    await makePackage(host, { title: 'A', price: 1000 });
    await makePackage(host, { title: 'C', price: 2000 });
    const sorted = await request(app).get('/api/packages?sort=price_asc');
    expect(sorted.body.data.packages.map((p) => p.title)).toEqual(['A', 'C', 'B']);
    const page = await request(app).get('/api/packages?sort=price_asc&limit=2&page=2');
    expect(page.body.data.packages.map((p) => p.title)).toEqual(['B']);
    expect(page.body.data.pagination).toMatchObject({ total: 3, pages: 2, page: 2 });
  });

  it('returns 400 for a bad type or price', async () => {
    expect((await request(app).get('/api/packages?type=boat')).status).toBe(400);
    expect((await request(app).get('/api/packages?minPrice=cheap')).status).toBe(400);
  });

  it('lets an admin list packages of any status, but not other users', async () => {
    const host = await makeHost();
    await makePackage(host, { status: 'draft' });
    const admin = await loginAs('admin');
    const asAdmin = await request(app).get('/api/packages?status=all').set('Cookie', admin);
    expect(asAdmin.body.data.packages).toHaveLength(1);
    const asGuest = await request(app).get('/api/packages?status=all');
    expect(asGuest.body.data.packages).toHaveLength(0);
  });
});

describe('GET /api/packages/mine', () => {
  it('returns only the provider own packages, including drafts', async () => {
    const a = await providerA();
    const b = await providerB();
    await create(a, { title: 'Mine' });
    await create(b, { title: 'Theirs' });
    const res = await request(app).get('/api/packages/mine').set('Cookie', a);
    expect(res.status).toBe(200);
    expect(res.body.data.packages.map((p) => p.title)).toEqual(['Mine']);
  });

  it('returns 401 without a login and 403 for a traveller or admin', async () => {
    expect((await request(app).get('/api/packages/mine')).status).toBe(401);
    expect((await request(app).get('/api/packages/mine').set('Cookie', await loginAs('traveller'))).status).toBe(403);
    expect((await request(app).get('/api/packages/mine').set('Cookie', await loginAs('admin'))).status).toBe(403);
  });
});

describe('GET /api/packages/:id', () => {
  it('returns a published package with its visible reviews', async () => {
    const host = await makeHost();
    const pkg = await makePackage(host);
    const guest = await User.create({ name: 'Guest', email: 'guest@example.com', password: 'password123', role: 'traveller' });
    await Review.create([
      { package: pkg._id, user: guest._id, booking: new mongoose.Types.ObjectId(), rating: 5, comment: 'Quiet and clean', isHidden: false },
      { package: pkg._id, user: guest._id, booking: new mongoose.Types.ObjectId(), rating: 1, comment: 'Hidden one', isHidden: true },
    ]);
    const res = await request(app).get(`/api/packages/${pkg._id}`);
    expect(res.status).toBe(200);
    expect(res.body.data.package.title).toBe('Ocean View Villa');
    expect(res.body.data.reviews).toHaveLength(1);
  });

  it('hides a draft from the public but shows it to its owner and an admin', async () => {
    const a = await providerA();
    const b = await providerB();
    const created = await create(a);
    const url = `/api/packages/${created.body.data.package._id}`;
    expect((await request(app).get(url)).status).toBe(404);
    expect((await request(app).get(url).set('Cookie', b)).status).toBe(404);
    expect((await request(app).get(url).set('Cookie', a)).status).toBe(200);
    expect((await request(app).get(url).set('Cookie', await loginAs('admin'))).status).toBe(200);
  });

  it('returns 404 for an unknown id and 400 for a bad id', async () => {
    expect((await request(app).get(`/api/packages/${new mongoose.Types.ObjectId()}`)).status).toBe(404);
    expect((await request(app).get('/api/packages/nope')).status).toBe(400);
  });
});

describe('POST /api/packages', () => {
  it('lets a provider create a draft with the price unit set from the type', async () => {
    const cookie = await providerA();
    const stay = await create(cookie);
    expect(stay.status).toBe(201);
    expect(stay.body.data.package).toMatchObject({ status: 'draft', priceUnit: 'per night' });
    const tour = await create(cookie, { type: 'tour', title: 'Old Goa tour' });
    expect(tour.body.data.package.priceUnit).toBe('per person');
  });

  it('returns 401 without a login', async () => {
    expect((await request(app).post('/api/packages').send(body())).status).toBe(401);
  });

  it('returns 403 for a traveller and an admin', async () => {
    expect((await create(await loginAs('traveller'))).status).toBe(403);
    expect((await create(await loginAs('admin'))).status).toBe(403);
  });

  it('returns 400 for bad input or an unknown destination', async () => {
    const cookie = await providerA();
    const bad = await create(cookie, { price: 'free', capacity: 0, title: 'x' });
    expect(bad.status).toBe(400);
    expect(bad.body.errors.length).toBeGreaterThan(0);
    const missing = await create(cookie, { destination: new mongoose.Types.ObjectId().toString() });
    expect(missing.status).toBe(400);
    expect(missing.body.message).toBe('Destination not found');
  });
});

describe('PUT /api/packages/:id', () => {
  it('lets the owner edit and keeps the status unchanged', async () => {
    const cookie = await providerA();
    const created = await create(cookie);
    const id = created.body.data.package._id;
    const res = await request(app)
      .put(`/api/packages/${id}`)
      .set('Cookie', cookie)
      .send(body({ title: 'Sea View Villa', price: 5000, status: 'published' }));
    expect(res.status).toBe(200);
    expect(res.body.data.package).toMatchObject({ title: 'Sea View Villa', price: 5000, status: 'draft' });
  });

  it('gives provider A a 403 when editing provider B package', async () => {
    const a = await providerA();
    const b = await providerB();
    const created = await create(b);
    const id = created.body.data.package._id;
    const res = await request(app).put(`/api/packages/${id}`).set('Cookie', a).send(body({ title: 'Stolen' }));
    expect(res.status).toBe(403);
    expect(res.body.message).toBe('Not your package');
    expect((await Package.findById(id)).title).toBe('Ocean View Villa');
  });

  it('lets an admin edit any package', async () => {
    const created = await create(await providerA());
    const res = await request(app)
      .put(`/api/packages/${created.body.data.package._id}`)
      .set('Cookie', await loginAs('admin'))
      .send(body({ title: 'Edited by admin' }));
    expect(res.status).toBe(200);
  });

  it('returns 401, 403 (traveller), 400 and 404', async () => {
    const cookie = await providerA();
    const created = await create(cookie);
    const url = `/api/packages/${created.body.data.package._id}`;
    expect((await request(app).put(url).send(body())).status).toBe(401);
    expect((await request(app).put(url).set('Cookie', await loginAs('traveller')).send(body())).status).toBe(403);
    expect((await request(app).put(url).set('Cookie', cookie).send(body({ price: -5 }))).status).toBe(400);
    expect((await request(app).put(`/api/packages/${new mongoose.Types.ObjectId()}`).set('Cookie', cookie).send(body())).status).toBe(404);
  });
});

describe('PATCH /api/packages/:id/status', () => {
  it('lets the owner publish and pause', async () => {
    const cookie = await providerA();
    const created = await create(cookie);
    const url = `/api/packages/${created.body.data.package._id}/status`;
    const published = await request(app).patch(url).set('Cookie', cookie).send({ status: 'published' });
    expect(published.body.data.package.status).toBe('published');
    expect((await request(app).get('/api/packages')).body.data.packages).toHaveLength(1);
    const paused = await request(app).patch(url).set('Cookie', cookie).send({ status: 'paused' });
    expect(paused.body.data.package.status).toBe('paused');
    expect((await request(app).get('/api/packages')).body.data.packages).toHaveLength(0);
  });

  it('returns 401, 403 (other provider), 403 (traveller), 400 and 404', async () => {
    const a = await providerA();
    const b = await providerB();
    const created = await create(a);
    const url = `/api/packages/${created.body.data.package._id}/status`;
    expect((await request(app).patch(url).send({ status: 'published' })).status).toBe(401);
    expect((await request(app).patch(url).set('Cookie', b).send({ status: 'published' })).status).toBe(403);
    expect((await request(app).patch(url).set('Cookie', await loginAs('traveller')).send({ status: 'published' })).status).toBe(403);
    expect((await request(app).patch(url).set('Cookie', a).send({ status: 'closed' })).status).toBe(400);
    const missing = `/api/packages/${new mongoose.Types.ObjectId()}/status`;
    expect((await request(app).patch(missing).set('Cookie', a).send({ status: 'published' })).status).toBe(404);
  });
});

describe('DELETE /api/packages/:id', () => {
  it('lets the owner delete a package with no bookings', async () => {
    const cookie = await providerA();
    const created = await create(cookie);
    const res = await request(app).delete(`/api/packages/${created.body.data.package._id}`).set('Cookie', cookie);
    expect(res.status).toBe(200);
    expect(await Package.countDocuments()).toBe(0);
  });

  it('returns 401, 403 (other provider), 403 (traveller) and 404', async () => {
    const a = await providerA();
    const created = await create(a);
    const url = `/api/packages/${created.body.data.package._id}`;
    expect((await request(app).delete(url)).status).toBe(401);
    expect((await request(app).delete(url).set('Cookie', await providerB())).status).toBe(403);
    expect((await request(app).delete(url).set('Cookie', await loginAs('traveller'))).status).toBe(403);
    expect((await request(app).delete(`/api/packages/${new mongoose.Types.ObjectId()}`).set('Cookie', a)).status).toBe(404);
    expect(await Package.countDocuments()).toBe(1);
  });

  it('returns 409 while future pending or confirmed bookings exist, then allows it', async () => {
    const cookie = await providerA();
    const created = await create(cookie);
    const id = created.body.data.package._id;
    const future = new Date(Date.now() + 10 * 86400000);
    const bookings = mongoose.connection.collection('bookings');
    const { insertedId } = await bookings.insertOne({ package: new mongoose.Types.ObjectId(id), status: 'confirmed', endDate: future });
    expect((await request(app).delete(`/api/packages/${id}`).set('Cookie', cookie)).status).toBe(409);
    await bookings.updateOne({ _id: insertedId }, { $set: { status: 'cancelled' } });
    expect((await request(app).delete(`/api/packages/${id}`).set('Cookie', cookie)).status).toBe(200);
  });

  it('lets an admin delete any package', async () => {
    const created = await create(await providerA());
    const res = await request(app)
      .delete(`/api/packages/${created.body.data.package._id}`)
      .set('Cookie', await loginAs('admin'));
    expect(res.status).toBe(200);
  });
});
