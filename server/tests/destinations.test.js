const request = require('supertest');
const mongoose = require('mongoose');
const { app, loginAs } = require('./helpers');
const Destination = require('../src/models/Destination');
const Package = require('../src/models/Package');
const User = require('../src/models/User');

const goa = {
  name: 'Goa',
  state: 'Goa',
  description: 'Beaches, old churches and relaxed food shacks along the Arabian Sea coast.',
  category: 'beach',
  bestTimeToVisit: 'November to February',
  imageUrls: ['https://example.com/goa.jpg'],
};

const makeDestination = (overrides = {}) => Destination.create({ ...goa, slug: 'goa', ...overrides });

const makeHost = (overrides = {}) =>
  User.create({ name: 'Host', email: 'host@example.com', password: 'password123', role: 'provider', ...overrides });

const makePackage = (host, destination, overrides = {}) =>
  Package.create({
    title: 'Beach hut',
    description: 'A comfortable place to stay with everything you need.',
    capacity: 2,
    price: 1900,
    provider: host._id,
    destination: destination._id,
    type: 'stay',
    priceUnit: 'per night',
    ...overrides,
  });

describe('GET /api/destinations', () => {
  it('lists active destinations without a login and hides inactive ones', async () => {
    await makeDestination();
    await makeDestination({ name: 'Hidden', slug: 'hidden', isActive: false });
    const res = await request(app).get('/api/destinations');
    expect(res.status).toBe(200);
    expect(res.body.data.destinations).toHaveLength(1);
    expect(res.body.data.pagination.total).toBe(1);
  });

  it('shows inactive destinations to an admin', async () => {
    await makeDestination({ isActive: false });
    const cookie = await loginAs('admin');
    const res = await request(app).get('/api/destinations').set('Cookie', cookie);
    expect(res.body.data.destinations).toHaveLength(1);
  });

  it('filters by category, searches and paginates', async () => {
    await makeDestination();
    await makeDestination({ name: 'Manali', slug: 'manali', category: 'mountain', state: 'Himachal Pradesh' });
    await makeDestination({ name: 'Jaipur', slug: 'jaipur', category: 'heritage', state: 'Rajasthan' });

    const byCategory = await request(app).get('/api/destinations?category=mountain');
    expect(byCategory.body.data.destinations.map((d) => d.name)).toEqual(['Manali']);

    const bySearch = await request(app).get('/api/destinations?search=rajasthan');
    expect(bySearch.body.data.destinations.map((d) => d.name)).toEqual(['Jaipur']);

    const page = await request(app).get('/api/destinations?limit=2&page=2');
    expect(page.body.data.destinations).toHaveLength(1);
    expect(page.body.data.pagination.pages).toBe(2);
  });

  it('returns 400 for a bad category or page', async () => {
    expect((await request(app).get('/api/destinations?category=space')).status).toBe(400);
    expect((await request(app).get('/api/destinations?page=abc')).status).toBe(400);
  });

  it('adds the starting stay price from published packages only', async () => {
    const destination = await makeDestination();
    const host = await makeHost();
    await makePackage(host, destination, { title: 'Cheap draft', price: 500, status: 'draft' });
    await makePackage(host, destination, { title: 'Beach hut', price: 1900, status: 'published' });
    await makePackage(host, destination, { title: 'Villa', price: 4200, status: 'published' });
    const res = await request(app).get('/api/destinations');
    expect(res.body.data.destinations[0].startingPrice).toBe(1900);
  });
});

describe('GET /api/destinations/:slug', () => {
  it('returns the destination with its published packages', async () => {
    const destination = await makeDestination();
    const host = await makeHost();
    await makePackage(host, destination, { title: 'Published stay', status: 'published' });
    await makePackage(host, destination, { title: 'Paused stay', status: 'paused' });

    const res = await request(app).get('/api/destinations/goa');
    expect(res.status).toBe(200);
    expect(res.body.data.destination.name).toBe('Goa');
    expect(res.body.data.packages.map((p) => p.title)).toEqual(['Published stay']);
  });

  it('hides packages of a deactivated provider', async () => {
    const destination = await makeDestination();
    const host = await makeHost({ isActive: false });
    await makePackage(host, destination, { status: 'published' });
    const res = await request(app).get('/api/destinations/goa');
    expect(res.body.data.packages).toHaveLength(0);
  });

  it('returns 404 for an unknown or inactive destination', async () => {
    expect((await request(app).get('/api/destinations/nowhere')).status).toBe(404);
    await makeDestination({ isActive: false });
    expect((await request(app).get('/api/destinations/goa')).status).toBe(404);
  });
});

describe('POST /api/destinations', () => {
  it('lets an admin create one and builds the slug from the name', async () => {
    const cookie = await loginAs('admin');
    const res = await request(app).post('/api/destinations').set('Cookie', cookie).send({ ...goa, name: 'Rann of Kutch' });
    expect(res.status).toBe(201);
    expect(res.body.data.destination.slug).toBe('rann-of-kutch');
  });

  it('returns 401 without a login', async () => {
    expect((await request(app).post('/api/destinations').send(goa)).status).toBe(401);
  });

  it('returns 403 for a traveller and a provider', async () => {
    const traveller = await loginAs('traveller');
    const provider = await loginAs('provider');
    expect((await request(app).post('/api/destinations').set('Cookie', traveller).send(goa)).status).toBe(403);
    expect((await request(app).post('/api/destinations').set('Cookie', provider).send(goa)).status).toBe(403);
  });

  it('returns 400 for bad input', async () => {
    const cookie = await loginAs('admin');
    const res = await request(app).post('/api/destinations').set('Cookie', cookie).send({ ...goa, category: 'space', name: 'x' });
    expect(res.status).toBe(400);
    expect(res.body.errors.length).toBeGreaterThan(0);
  });

  it('returns 409 for a duplicate name', async () => {
    const cookie = await loginAs('admin');
    await request(app).post('/api/destinations').set('Cookie', cookie).send(goa);
    const res = await request(app).post('/api/destinations').set('Cookie', cookie).send(goa);
    expect(res.status).toBe(409);
  });
});

describe('PUT /api/destinations/:id', () => {
  it('lets an admin update and rebuilds the slug when the name changes', async () => {
    const destination = await makeDestination();
    const cookie = await loginAs('admin');
    const res = await request(app).put(`/api/destinations/${destination._id}`).set('Cookie', cookie).send({ ...goa, name: 'North Goa' });
    expect(res.status).toBe(200);
    expect(res.body.data.destination.slug).toBe('north-goa');
  });

  it('returns 401, 403, 400 and 404 where they apply', async () => {
    const destination = await makeDestination();
    const admin = await loginAs('admin');
    const traveller = await loginAs('traveller');
    const url = `/api/destinations/${destination._id}`;
    expect((await request(app).put(url).send(goa)).status).toBe(401);
    expect((await request(app).put(url).set('Cookie', traveller).send(goa)).status).toBe(403);
    expect((await request(app).put(url).set('Cookie', admin).send({ ...goa, description: 'short' })).status).toBe(400);
    expect((await request(app).put(`/api/destinations/${new mongoose.Types.ObjectId()}`).set('Cookie', admin).send(goa)).status).toBe(404);
    expect((await request(app).put('/api/destinations/not-an-id').set('Cookie', admin).send(goa)).status).toBe(400);
  });

  it('returns 409 when the new name is taken', async () => {
    await makeDestination();
    const other = await makeDestination({ name: 'Manali', slug: 'manali' });
    const cookie = await loginAs('admin');
    const res = await request(app).put(`/api/destinations/${other._id}`).set('Cookie', cookie).send({ ...goa, name: 'Goa' });
    expect(res.status).toBe(409);
  });
});

describe('DELETE /api/destinations/:id', () => {
  it('lets an admin delete an empty destination', async () => {
    const destination = await makeDestination();
    const cookie = await loginAs('admin');
    const res = await request(app).delete(`/api/destinations/${destination._id}`).set('Cookie', cookie);
    expect(res.status).toBe(200);
    expect(await Destination.countDocuments()).toBe(0);
  });

  it('returns 401, 403 and 404', async () => {
    const destination = await makeDestination();
    const admin = await loginAs('admin');
    const provider = await loginAs('provider');
    expect((await request(app).delete(`/api/destinations/${destination._id}`)).status).toBe(401);
    expect((await request(app).delete(`/api/destinations/${destination._id}`).set('Cookie', provider)).status).toBe(403);
    expect((await request(app).delete(`/api/destinations/${new mongoose.Types.ObjectId()}`).set('Cookie', admin)).status).toBe(404);
  });

  it('returns 409 when packages still use the destination', async () => {
    const destination = await makeDestination();
    const host = await makeHost();
    await makePackage(host, destination);
    const cookie = await loginAs('admin');
    const res = await request(app).delete(`/api/destinations/${destination._id}`).set('Cookie', cookie);
    expect(res.status).toBe(409);
  });
});
