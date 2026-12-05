const request = require('supertest');
const mongoose = require('mongoose');
const { app, loginAs } = require('./helpers');
const Destination = require('../src/models/Destination');
const Package = require('../src/models/Package');
const Trip = require('../src/models/Trip');
const ItineraryItem = require('../src/models/ItineraryItem');
const User = require('../src/models/User');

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

const tripBody = (overrides = {}) => ({
  title: 'Goa Beach Escape',
  destination: destination._id.toString(),
  startDate: '2027-06-12',
  endDate: '2027-06-15',
  travellersCount: 2,
  ...overrides,
});

const travellerA = () => loginAs('traveller', { email: 'a@example.com' });
const travellerB = () => loginAs('traveller', { email: 'b@example.com' });
const createTrip = (cookie, overrides) => request(app).post('/api/trips').set('Cookie', cookie).send(tripBody(overrides));
const addItem = (cookie, tripId, overrides = {}) =>
  request(app)
    .post(`/api/trips/${tripId}/items`)
    .set('Cookie', cookie)
    .send({ dayNumber: 1, title: 'Sunset at Fort Aguada', time: '17:30', location: 'Sinquerim', ...overrides });

const makeTripWithThreeItems = async () => {
  const cookie = await travellerA();
  const created = await createTrip(cookie);
  const tripId = created.body.data.trip._id;
  const first = await addItem(cookie, tripId, { title: 'Check in', time: '14:00' });
  const second = await addItem(cookie, tripId, { title: 'Sunset', time: '17:30' });
  const third = await addItem(cookie, tripId, { title: 'Dinner', time: '20:00' });
  return { cookie, tripId, ids: [first, second, third].map((r) => r.body.data.item._id) };
};

const titlesOfDay = async (cookie, tripId, day = 1) => {
  const res = await request(app).get(`/api/trips/${tripId}`).set('Cookie', cookie);
  return res.body.data.trip.days[day - 1].items.map((i) => i.title);
};

describe('POST /api/trips', () => {
  it('lets a traveller create a trip', async () => {
    const res = await createTrip(await travellerA());
    expect(res.status).toBe(201);
    expect(res.body.data.trip).toMatchObject({ title: 'Goa Beach Escape', travellersCount: 2 });
  });

  it('returns 401 without a login', async () => {
    expect((await request(app).post('/api/trips').send(tripBody())).status).toBe(401);
  });

  it('returns 403 for a provider and an admin', async () => {
    expect((await createTrip(await loginAs('provider'))).status).toBe(403);
    expect((await createTrip(await loginAs('admin'))).status).toBe(403);
  });

  it('returns 400 when the end date is not after the start date', async () => {
    const cookie = await travellerA();
    const same = await createTrip(cookie, { endDate: '2027-06-12' });
    expect(same.status).toBe(400);
    expect(same.body.message).toBe('End date must be after start date');
    expect((await createTrip(cookie, { endDate: '2027-06-01' })).status).toBe(400);
  });

  it('returns 400 for bad input, a missing date and an unknown destination', async () => {
    const cookie = await travellerA();
    expect((await createTrip(cookie, { title: 'x', travellersCount: 0 })).status).toBe(400);
    expect((await createTrip(cookie, { startDate: undefined })).status).toBe(400);
    const missing = await createTrip(cookie, { destination: new mongoose.Types.ObjectId().toString() });
    expect(missing.status).toBe(400);
    expect(missing.body.message).toBe('Destination not found');
  });
});

describe('GET /api/trips', () => {
  it('lists only the own trips with day and item counts', async () => {
    const a = await travellerA();
    const b = await travellerB();
    const created = await createTrip(a);
    await addItem(a, created.body.data.trip._id);
    await createTrip(b, { title: 'Other trip' });
    const res = await request(app).get('/api/trips').set('Cookie', a);
    expect(res.status).toBe(200);
    expect(res.body.data.trips).toHaveLength(1);
    expect(res.body.data.trips[0]).toMatchObject({ dayCount: 4, itemCount: 1 });
    expect(res.body.data.trips[0].destination.name).toBe('Goa');
  });

  it('paginates and returns 401 and 403 where they apply', async () => {
    const a = await travellerA();
    await createTrip(a, { title: 'First trip' });
    await createTrip(a, { title: 'Second trip' });
    const page = await request(app).get('/api/trips?limit=1&page=2').set('Cookie', a);
    expect(page.body.data.trips).toHaveLength(1);
    expect(page.body.data.pagination.pages).toBe(2);
    expect((await request(app).get('/api/trips')).status).toBe(401);
    expect((await request(app).get('/api/trips').set('Cookie', await loginAs('provider'))).status).toBe(403);
    expect((await request(app).get('/api/trips?page=abc').set('Cookie', a)).status).toBe(400);
  });
});

describe('GET /api/trips/:id', () => {
  it('returns the trip with one entry per day and items sorted by order', async () => {
    const { cookie, tripId } = await makeTripWithThreeItems();
    await addItem(cookie, tripId, { dayNumber: 3, title: 'Beach day' });
    const res = await request(app).get(`/api/trips/${tripId}`).set('Cookie', cookie);
    expect(res.status).toBe(200);
    const { days } = res.body.data.trip;
    expect(days).toHaveLength(4);
    expect(days.map((d) => d.dayNumber)).toEqual([1, 2, 3, 4]);
    expect(days[0].items.map((i) => i.title)).toEqual(['Check in', 'Sunset', 'Dinner']);
    expect(days[1].items).toHaveLength(0);
    expect(days[2].items.map((i) => i.title)).toEqual(['Beach day']);
  });

  it('adds a cost estimate from the cheapest published packages at the destination', async () => {
    const cookie = await travellerA();
    const host = await User.create({ name: 'Host', email: 'host@example.com', password: 'password123', role: 'provider' });
    const base = {
      description: 'A comfortable place to stay with everything you need.',
      capacity: 4, provider: host._id, destination: destination._id, status: 'published',
    };
    await Package.create({ ...base, title: 'Villa', type: 'stay', priceUnit: 'per night', price: 4200 });
    await Package.create({ ...base, title: 'Hut', type: 'stay', priceUnit: 'per night', price: 1900 });
    await Package.create({ ...base, title: 'Cheap draft', type: 'stay', priceUnit: 'per night', price: 500, status: 'draft' });
    await Package.create({ ...base, title: 'Kayaking', type: 'activity', priceUnit: 'per person', price: 800 });
    const created = await createTrip(cookie);
    const res = await request(app).get(`/api/trips/${created.body.data.trip._id}`).set('Cookie', cookie);
    expect(res.body.data.trip.estimate).toMatchObject({
      nights: 3, stayPerNight: 1900, stayTotal: 5700, activityPerPerson: 800, activityTotal: 1600, total: 7300,
    });
  });

  it('returns 403 for another traveller, 401, 403 for a provider, 404 and 400', async () => {
    const a = await travellerA();
    const created = await createTrip(a);
    const url = `/api/trips/${created.body.data.trip._id}`;
    const other = await request(app).get(url).set('Cookie', await travellerB());
    expect(other.status).toBe(403);
    expect(other.body.message).toBe('Not your trip');
    expect((await request(app).get(url)).status).toBe(401);
    expect((await request(app).get(url).set('Cookie', await loginAs('provider'))).status).toBe(403);
    expect((await request(app).get(`/api/trips/${new mongoose.Types.ObjectId()}`).set('Cookie', a)).status).toBe(404);
    expect((await request(app).get('/api/trips/nope').set('Cookie', a)).status).toBe(400);
  });
});

describe('PUT /api/trips/:id', () => {
  it('lets the owner update the trip', async () => {
    const a = await travellerA();
    const created = await createTrip(a);
    const res = await request(app).put(`/api/trips/${created.body.data.trip._id}`).set('Cookie', a).send(tripBody({ title: 'Goa in June', endDate: '2027-06-16' }));
    expect(res.status).toBe(200);
    expect(res.body.data.trip.title).toBe('Goa in June');
  });

  it('refuses to shorten the trip below a day that still has items', async () => {
    const { cookie, tripId } = await makeTripWithThreeItems();
    await addItem(cookie, tripId, { dayNumber: 4, title: 'Last day' });
    const res = await request(app).put(`/api/trips/${tripId}`).set('Cookie', cookie).send(tripBody({ endDate: '2027-06-14' }));
    expect(res.status).toBe(400);
    expect((await Trip.findById(tripId)).endDate.toISOString()).toContain('2027-06-15');
  });

  it('returns 401, 403 (other traveller), 403 (provider), 400 and 404', async () => {
    const a = await travellerA();
    const created = await createTrip(a);
    const url = `/api/trips/${created.body.data.trip._id}`;
    expect((await request(app).put(url).send(tripBody())).status).toBe(401);
    expect((await request(app).put(url).set('Cookie', await travellerB()).send(tripBody())).status).toBe(403);
    expect((await request(app).put(url).set('Cookie', await loginAs('provider')).send(tripBody())).status).toBe(403);
    expect((await request(app).put(url).set('Cookie', a).send(tripBody({ endDate: '2027-06-10' }))).status).toBe(400);
    expect((await request(app).put(`/api/trips/${new mongoose.Types.ObjectId()}`).set('Cookie', a).send(tripBody())).status).toBe(404);
  });
});

describe('DELETE /api/trips/:id', () => {
  it('deletes the trip and its items', async () => {
    const { cookie, tripId } = await makeTripWithThreeItems();
    expect(await ItineraryItem.countDocuments()).toBe(3);
    const res = await request(app).delete(`/api/trips/${tripId}`).set('Cookie', cookie);
    expect(res.status).toBe(200);
    expect(await Trip.countDocuments()).toBe(0);
    expect(await ItineraryItem.countDocuments()).toBe(0);
  });

  it('returns 401, 403 (other traveller), 403 (provider) and 404', async () => {
    const a = await travellerA();
    const created = await createTrip(a);
    const url = `/api/trips/${created.body.data.trip._id}`;
    expect((await request(app).delete(url)).status).toBe(401);
    expect((await request(app).delete(url).set('Cookie', await travellerB())).status).toBe(403);
    expect((await request(app).delete(url).set('Cookie', await loginAs('provider'))).status).toBe(403);
    expect((await request(app).delete(`/api/trips/${new mongoose.Types.ObjectId()}`).set('Cookie', a)).status).toBe(404);
    expect(await Trip.countDocuments()).toBe(1);
  });
});

describe('POST /api/trips/:id/items', () => {
  it('adds items to the end of the day and keeps each day separate', async () => {
    const { cookie, tripId } = await makeTripWithThreeItems();
    const dayTwo = await addItem(cookie, tripId, { dayNumber: 2, title: 'Spice farm' });
    expect(dayTwo.status).toBe(201);
    expect(dayTwo.body.data.item.order).toBe(1);
    expect(await titlesOfDay(cookie, tripId, 1)).toEqual(['Check in', 'Sunset', 'Dinner']);
    expect(await titlesOfDay(cookie, tripId, 2)).toEqual(['Spice farm']);
  });

  it('returns 400 for a day outside the trip, a bad time or a missing title', async () => {
    const { cookie, tripId } = await makeTripWithThreeItems();
    const outside = await addItem(cookie, tripId, { dayNumber: 5 });
    expect(outside.status).toBe(400);
    expect(outside.body.message).toBe('This trip has only 4 days');
    expect((await addItem(cookie, tripId, { time: '25:99' })).status).toBe(400);
    expect((await addItem(cookie, tripId, { title: '' })).status).toBe(400);
    expect((await addItem(cookie, tripId, { dayNumber: 0 })).status).toBe(400);
  });

  it('returns 401, 403 (other traveller), 403 (provider) and 404', async () => {
    const { tripId } = await makeTripWithThreeItems();
    const body = { dayNumber: 1, title: 'Sneaky' };
    expect((await request(app).post(`/api/trips/${tripId}/items`).send(body)).status).toBe(401);
    expect((await addItem(await travellerB(), tripId)).status).toBe(403);
    expect((await addItem(await loginAs('provider'), tripId)).status).toBe(403);
    expect((await addItem(await travellerA2(), new mongoose.Types.ObjectId().toString())).status).toBe(404);
  });
});

const travellerA2 = () => loginAs('traveller', { email: 'c@example.com' });

describe('PUT and DELETE /api/trips/:id/items/:itemId', () => {
  it('lets the owner edit an item', async () => {
    const { cookie, tripId, ids } = await makeTripWithThreeItems();
    const res = await request(app)
      .put(`/api/trips/${tripId}/items/${ids[1]}`)
      .set('Cookie', cookie)
      .send({ dayNumber: 1, title: 'Sunset at the fort', time: '17:45', notes: 'Carry water' });
    expect(res.status).toBe(200);
    expect(res.body.data.item).toMatchObject({ title: 'Sunset at the fort', time: '17:45', order: 2 });
  });

  it('moves an item to another day and puts it at the end', async () => {
    const { cookie, tripId, ids } = await makeTripWithThreeItems();
    await addItem(cookie, tripId, { dayNumber: 2, title: 'Spice farm' });
    await request(app).put(`/api/trips/${tripId}/items/${ids[0]}`).set('Cookie', cookie).send({ dayNumber: 2, title: 'Check in' });
    expect(await titlesOfDay(cookie, tripId, 1)).toEqual(['Sunset', 'Dinner']);
    expect(await titlesOfDay(cookie, tripId, 2)).toEqual(['Spice farm', 'Check in']);
  });

  it('removes an item', async () => {
    const { cookie, tripId, ids } = await makeTripWithThreeItems();
    const res = await request(app).delete(`/api/trips/${tripId}/items/${ids[1]}`).set('Cookie', cookie);
    expect(res.status).toBe(200);
    expect(await titlesOfDay(cookie, tripId)).toEqual(['Check in', 'Dinner']);
  });

  it('returns 401, 403, 400 and 404', async () => {
    const { cookie, tripId, ids } = await makeTripWithThreeItems();
    const url = `/api/trips/${tripId}/items/${ids[0]}`;
    const body = { dayNumber: 1, title: 'Changed' };
    const other = await travellerB();
    expect((await request(app).put(url).send(body)).status).toBe(401);
    expect((await request(app).put(url).set('Cookie', other).send(body)).status).toBe(403);
    expect((await request(app).delete(url).set('Cookie', other)).status).toBe(403);
    expect((await request(app).delete(url).set('Cookie', await loginAs('provider'))).status).toBe(403);
    expect((await request(app).put(url).set('Cookie', cookie).send({ ...body, title: '' })).status).toBe(400);
    expect((await request(app).put(`/api/trips/${tripId}/items/nope`).set('Cookie', cookie).send(body)).status).toBe(400);
    const unknown = `/api/trips/${tripId}/items/${new mongoose.Types.ObjectId()}`;
    expect((await request(app).put(unknown).set('Cookie', cookie).send(body)).status).toBe(404);
    expect((await request(app).delete(unknown).set('Cookie', cookie)).status).toBe(404);
  });

  it('does not touch an item of another trip', async () => {
    const { cookie, ids } = await makeTripWithThreeItems();
    const other = await createTrip(cookie, { title: 'Second trip' });
    const res = await request(app).delete(`/api/trips/${other.body.data.trip._id}/items/${ids[0]}`).set('Cookie', cookie);
    expect(res.status).toBe(404);
    expect(await ItineraryItem.countDocuments()).toBe(3);
  });
});

describe('PATCH /api/trips/:id/items/:itemId/move', () => {
  const move = (cookie, tripId, itemId, direction) =>
    request(app).patch(`/api/trips/${tripId}/items/${itemId}/move`).set('Cookie', cookie).send({ direction });

  it('swaps an item with its neighbour and the order survives a reload', async () => {
    const { cookie, tripId, ids } = await makeTripWithThreeItems();
    const down = await move(cookie, tripId, ids[0], 'down');
    expect(down.status).toBe(200);
    expect(down.body.data.items.map((i) => i.title)).toEqual(['Sunset', 'Check in', 'Dinner']);
    expect(await titlesOfDay(cookie, tripId)).toEqual(['Sunset', 'Check in', 'Dinner']);

    await move(cookie, tripId, ids[2], 'up');
    expect(await titlesOfDay(cookie, tripId)).toEqual(['Sunset', 'Dinner', 'Check in']);
    const stored = await ItineraryItem.find({ trip: tripId }).sort({ order: 1 });
    expect(stored.map((i) => i.title)).toEqual(['Sunset', 'Dinner', 'Check in']);
  });

  it('only swaps within the same day', async () => {
    const { cookie, tripId, ids } = await makeTripWithThreeItems();
    await addItem(cookie, tripId, { dayNumber: 2, title: 'Day two item' });
    await move(cookie, tripId, ids[2], 'down').then((res) => expect(res.status).toBe(400));
    expect(await titlesOfDay(cookie, tripId, 2)).toEqual(['Day two item']);
  });

  it('returns 400 at the edges and for a bad direction', async () => {
    const { cookie, tripId, ids } = await makeTripWithThreeItems();
    const top = await move(cookie, tripId, ids[0], 'up');
    expect(top.status).toBe(400);
    expect(top.body.message).toBe('Already the first item of the day');
    const bottom = await move(cookie, tripId, ids[2], 'down');
    expect(bottom.status).toBe(400);
    expect(bottom.body.message).toBe('Already the last item of the day');
    expect((await move(cookie, tripId, ids[0], 'sideways')).status).toBe(400);
  });

  it('returns 401, 403 (other traveller), 403 (provider) and 404', async () => {
    const { cookie, tripId, ids } = await makeTripWithThreeItems();
    const url = `/api/trips/${tripId}/items/${ids[0]}/move`;
    expect((await request(app).patch(url).send({ direction: 'down' })).status).toBe(401);
    expect((await move(await travellerB(), tripId, ids[0], 'down')).status).toBe(403);
    expect((await move(await loginAs('provider'), tripId, ids[0], 'down')).status).toBe(403);
    expect((await move(cookie, tripId, new mongoose.Types.ObjectId().toString(), 'down')).status).toBe(404);
    expect((await move(cookie, new mongoose.Types.ObjectId().toString(), ids[0], 'down')).status).toBe(404);
  });
});
