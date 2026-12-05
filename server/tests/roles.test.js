const express = require('express');
const request = require('supertest');
const cookieParser = require('cookie-parser');
const { protect, authorize } = require('../src/middleware/auth');
const { notFound, errorHandler } = require('../src/middleware/error');
const { loginAs } = require('./helpers');

const testApp = express();
testApp.use(cookieParser());
testApp.get('/admin-only', protect, authorize('admin'), (req, res) => res.json({ success: true }));
testApp.get('/provider-or-admin', protect, authorize('provider', 'admin'), (req, res) => res.json({ success: true }));
testApp.use(notFound);
testApp.use(errorHandler);

describe('authorize', () => {
  it('returns 401 without a login', async () => {
    const res = await request(testApp).get('/admin-only');
    expect(res.status).toBe(401);
  });

  it('returns 403 when a traveller calls an admin-only route', async () => {
    const cookie = await loginAs('traveller');
    const res = await request(testApp).get('/admin-only').set('Cookie', cookie);
    expect(res.status).toBe(403);
    expect(res.body.success).toBe(false);
  });

  it('returns 403 when a provider calls an admin-only route', async () => {
    const cookie = await loginAs('provider');
    const res = await request(testApp).get('/admin-only').set('Cookie', cookie);
    expect(res.status).toBe(403);
  });

  it('lets an admin through', async () => {
    const cookie = await loginAs('admin');
    const res = await request(testApp).get('/admin-only').set('Cookie', cookie);
    expect(res.status).toBe(200);
  });

  it('accepts any of several allowed roles and blocks the rest', async () => {
    const providerCookie = await loginAs('provider');
    const travellerCookie = await loginAs('traveller');
    expect((await request(testApp).get('/provider-or-admin').set('Cookie', providerCookie)).status).toBe(200);
    expect((await request(testApp).get('/provider-or-admin').set('Cookie', travellerCookie)).status).toBe(403);
  });
});
