const request = require('supertest');
const { app, loginAs } = require('./helpers');
const env = require('../src/config/env');
const weatherService = require('../src/services/weatherService');
const Destination = require('../src/models/Destination');

const goa = {
  name: 'Goa', slug: 'goa', state: 'Goa', category: 'beach', bestTimeToVisit: 'November to February',
  description: 'Beaches, old churches and relaxed food shacks along the Arabian Sea coast.',
  location: { lat: 15.4989, lng: 73.8278 },
};

const apiBody = { main: { temp: 29.6, humidity: 72 }, weather: [{ main: 'Clouds', description: 'scattered clouds', icon: '03d' }] };
let fetchMock;

beforeEach(async () => {
  env.openWeatherKey = 'weather-key';
  weatherService.clearCache();
  await Destination.create(goa);
  fetchMock = jest.spyOn(global, 'fetch').mockImplementation(async () => ({ ok: true, json: async () => apiBody }));
});

afterEach(() => {
  fetchMock.mockRestore();
  env.openWeatherKey = undefined;
});

describe('GET /api/destinations/:slug/weather', () => {
  it('returns the weather without a login and never exposes the key', async () => {
    const res = await request(app).get('/api/destinations/goa/weather');
    expect(res.status).toBe(200);
    expect(res.body.data.weather).toEqual({ temperature: 30, condition: 'Clouds', description: 'scattered clouds', icon: '03d', humidity: 72 });
    expect(JSON.stringify(res.body)).not.toMatch(/weather-key/);
    const [url] = fetchMock.mock.calls[0];
    expect(url).toContain('lat=15.4989');
    expect(url).toContain('lon=73.8278');
    expect(url).toContain('units=metric');
  });

  it('caches the result so the API is called once', async () => {
    await request(app).get('/api/destinations/goa/weather');
    await request(app).get('/api/destinations/goa/weather');
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('calls the API again after 30 minutes', async () => {
    await request(app).get('/api/destinations/goa/weather');
    const now = Date.now();
    const spy = jest.spyOn(Date, 'now').mockReturnValue(now + 31 * 60 * 1000);
    await request(app).get('/api/destinations/goa/weather');
    spy.mockRestore();
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('returns 503 when the API refuses', async () => {
    fetchMock.mockImplementation(async () => ({ ok: false, status: 401, json: async () => ({}) }));
    const res = await request(app).get('/api/destinations/goa/weather');
    expect(res.status).toBe(503);
    expect(res.body.message).toBe('Weather is not available right now');
  });

  it('returns 503 when the network fails', async () => {
    fetchMock.mockImplementation(async () => { throw new Error('offline'); });
    expect((await request(app).get('/api/destinations/goa/weather')).status).toBe(503);
  });

  it('returns 503 without calling the API when the key is missing', async () => {
    env.openWeatherKey = undefined;
    const res = await request(app).get('/api/destinations/goa/weather');
    expect(res.status).toBe(503);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('returns 404 for an unknown or inactive destination and for one without coordinates', async () => {
    expect((await request(app).get('/api/destinations/nowhere/weather')).status).toBe(404);
    await Destination.create({ ...goa, name: 'Quiet', slug: 'quiet', isActive: false });
    expect((await request(app).get('/api/destinations/quiet/weather')).status).toBe(404);
    await Destination.create({ ...goa, name: 'Lost', slug: 'lost', location: undefined });
    expect((await request(app).get('/api/destinations/lost/weather')).status).toBe(404);
  });
});

describe('destination coordinates', () => {
  it('are returned in list and detail responses', async () => {
    const list = await request(app).get('/api/destinations');
    expect(list.body.data.destinations[0].location).toEqual({ lat: 15.4989, lng: 73.8278 });
    const detail = await request(app).get('/api/destinations/goa');
    expect(detail.body.data.destination.location).toEqual({ lat: 15.4989, lng: 73.8278 });
  });

  it('can be set by an admin and are validated', async () => {
    const admin = await loginAs('admin');
    const body = { name: 'Kutch', state: 'Gujarat', category: 'adventure', bestTimeToVisit: 'November to February', description: 'White salt desert, handicraft villages and clear winter nights.' };
    const ok = await request(app).post('/api/destinations').set('Cookie', admin).send({ ...body, location: { lat: 23.73, lng: 69.86 } });
    expect(ok.status).toBe(201);
    expect(ok.body.data.destination.location).toEqual({ lat: 23.73, lng: 69.86 });
    const bad = await request(app).post('/api/destinations').set('Cookie', admin).send({ ...body, name: 'Kutch Two', location: { lat: 123, lng: 69.86 } });
    expect(bad.status).toBe(400);
  });
});
