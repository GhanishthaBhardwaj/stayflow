const request = require('supertest');
const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const User = require('../src/models/User');
const { app, userData, registerUser, loginAs } = require('./helpers');

describe('GET /api/health', () => {
  it('returns ok', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });
});

describe('unknown route', () => {
  it('returns 404 in the standard format', async () => {
    const res = await request(app).get('/api/nothing');
    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
  });
});

describe('POST /api/auth/register', () => {
  it('creates a traveller, sets an httpOnly cookie and hides the password', async () => {
    const res = await registerUser();
    expect(res.status).toBe(201);
    expect(res.body.data.user.email).toBe(userData.email);
    expect(res.body.data.user.password).toBeUndefined();
    expect(res.headers['set-cookie'][0]).toMatch(/token=.*HttpOnly/i);
    expect(res.headers['set-cookie'][0]).toMatch(/SameSite=Lax/i);
  });

  it('stores a bcrypt hash, not the plain password', async () => {
    await registerUser();
    const user = await User.findOne({ email: userData.email }).select('+password');
    expect(user.password).not.toBe(userData.password);
    expect(user.password).toMatch(/^\$2[aby]\$10\$/);
  });

  it('allows the provider role', async () => {
    const res = await registerUser({ role: 'provider' });
    expect(res.status).toBe(201);
    expect(res.body.data.user.role).toBe('provider');
  });

  it('refuses the admin role', async () => {
    const res = await registerUser({ role: 'admin' });
    expect(res.status).toBe(400);
    expect(await User.countDocuments()).toBe(0);
  });

  it('returns 409 for a duplicate email', async () => {
    await registerUser();
    const res = await registerUser();
    expect(res.status).toBe(409);
  });

  it('returns 400 with field errors for bad input', async () => {
    const res = await registerUser({ email: 'not-an-email', password: '123' });
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.errors.map((e) => e.field)).toEqual(expect.arrayContaining(['email', 'password']));
  });
});

describe('POST /api/auth/login', () => {
  beforeEach(async () => {
    await registerUser();
  });

  it('logs in with correct credentials', async () => {
    const res = await request(app).post('/api/auth/login').send({ email: userData.email, password: userData.password });
    expect(res.status).toBe(200);
    expect(res.headers['set-cookie'][0]).toMatch(/token=/);
  });

  it('puts id and role in a 7 day token', async () => {
    const res = await request(app).post('/api/auth/login').send({ email: userData.email, password: userData.password });
    const token = res.headers['set-cookie'][0].split(';')[0].replace('token=', '');
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    expect(decoded.role).toBe('traveller');
    expect(decoded.id).toBeDefined();
    expect(decoded.exp - decoded.iat).toBe(7 * 24 * 60 * 60);
  });

  it('rejects a wrong password', async () => {
    const res = await request(app).post('/api/auth/login').send({ email: userData.email, password: 'wrongpass1' });
    expect(res.status).toBe(401);
  });

  it('rejects an unknown email', async () => {
    const res = await request(app).post('/api/auth/login').send({ email: 'nobody@example.com', password: 'password123' });
    expect(res.status).toBe(401);
  });

  it('blocks a deactivated user', async () => {
    await User.updateOne({ email: userData.email }, { isActive: false });
    const res = await request(app).post('/api/auth/login').send({ email: userData.email, password: userData.password });
    expect(res.status).toBe(403);
  });
});

describe('GET /api/auth/me and logout', () => {
  it('returns 401 without a cookie', async () => {
    const res = await request(app).get('/api/auth/me');
    expect(res.status).toBe(401);
  });

  it('returns 401 with a tampered token', async () => {
    const res = await request(app).get('/api/auth/me').set('Cookie', ['token=abc.def.ghi']);
    expect(res.status).toBe(401);
  });

  it('returns the current user with a valid cookie', async () => {
    const cookie = await loginAs('traveller');
    const res = await request(app).get('/api/auth/me').set('Cookie', cookie);
    expect(res.status).toBe(200);
    expect(res.body.data.user.email).toBe('traveller@example.com');
    expect(res.body.data.user.password).toBeUndefined();
  });

  it('returns 401 if the user was deactivated after login', async () => {
    const cookie = await loginAs('traveller');
    await User.updateOne({ email: 'traveller@example.com' }, { isActive: false });
    const res = await request(app).get('/api/auth/me').set('Cookie', cookie);
    expect(res.status).toBe(401);
  });

  it('logout clears the cookie', async () => {
    const cookie = await loginAs('traveller');
    const res = await request(app).post('/api/auth/logout').set('Cookie', cookie);
    expect(res.status).toBe(200);
    expect(res.headers['set-cookie'][0]).toMatch(/token=;/);
  });

  it('logout needs a login', async () => {
    const res = await request(app).post('/api/auth/logout');
    expect(res.status).toBe(401);
  });
});

describe('forgot and reset password', () => {
  let logSpy;

  beforeEach(() => {
    logSpy = jest.spyOn(console, 'log').mockImplementation(() => {});
  });

  afterEach(() => {
    logSpy.mockRestore();
  });

  const requestResetToken = async () => {
    await registerUser();
    await request(app).post('/api/auth/forgot-password').send({ email: userData.email });
    const output = logSpy.mock.calls.map((c) => c[0]).join('\n');
    return output.match(/reset-password\/([a-f0-9]+)/)[1];
  };

  it('stores only the hash of the token and logs the link', async () => {
    const token = await requestResetToken();
    const user = await User.findOne({ email: userData.email }).select('+resetPasswordToken +resetPasswordExpire');
    expect(user.resetPasswordToken).toBe(crypto.createHash('sha256').update(token).digest('hex'));
    expect(user.resetPasswordToken).not.toBe(token);
    const minutes = (user.resetPasswordExpire - Date.now()) / 60000;
    expect(minutes).toBeGreaterThan(14);
    expect(minutes).toBeLessThanOrEqual(15);
  });

  it('gives the same answer for an unknown email', async () => {
    const res = await request(app).post('/api/auth/forgot-password').send({ email: 'nobody@example.com' });
    expect(res.status).toBe(200);
  });

  it('resets the password with a valid token and the token works only once', async () => {
    const token = await requestResetToken();
    const res = await request(app).post(`/api/auth/reset-password/${token}`).send({ password: 'newpassword1' });
    expect(res.status).toBe(200);

    const login = await request(app).post('/api/auth/login').send({ email: userData.email, password: 'newpassword1' });
    expect(login.status).toBe(200);

    const again = await request(app).post(`/api/auth/reset-password/${token}`).send({ password: 'another1234' });
    expect(again.status).toBe(400);
  });

  it('rejects an expired token', async () => {
    const token = await requestResetToken();
    await User.updateOne({ email: userData.email }, { resetPasswordExpire: new Date(Date.now() - 1000) });
    const res = await request(app).post(`/api/auth/reset-password/${token}`).send({ password: 'newpassword1' });
    expect(res.status).toBe(400);
  });

  it('rejects a made-up token', async () => {
    const res = await request(app).post('/api/auth/reset-password/deadbeef').send({ password: 'newpassword1' });
    expect(res.status).toBe(400);
  });

  it('rejects a short new password', async () => {
    const token = await requestResetToken();
    const res = await request(app).post(`/api/auth/reset-password/${token}`).send({ password: 'short' });
    expect(res.status).toBe(400);
  });
});

describe('PATCH /api/users/me', () => {
  it('requires login', async () => {
    const res = await request(app).patch('/api/users/me').send({ name: 'New Name' });
    expect(res.status).toBe(401);
  });

  it('updates profile, preferences and saved travellers', async () => {
    const cookie = await loginAs('traveller');
    const res = await request(app)
      .patch('/api/users/me')
      .set('Cookie', cookie)
      .send({
        name: 'New Name',
        phone: '9999999999',
        preferences: { budget: 20000, interests: ['beach', 'food'] },
        savedTravellers: [{ name: 'Asha', age: 30, relation: 'sister' }],
      });
    expect(res.status).toBe(200);
    expect(res.body.data.user.name).toBe('New Name');
    expect(res.body.data.user.preferences.interests).toEqual(['beach', 'food']);
    expect(res.body.data.user.savedTravellers[0].name).toBe('Asha');
  });

  it('cannot change role or email', async () => {
    const cookie = await loginAs('traveller');
    await request(app).patch('/api/users/me').set('Cookie', cookie).send({ role: 'admin', email: 'x@example.com' });
    const user = await User.findOne({ email: 'traveller@example.com' });
    expect(user.role).toBe('traveller');
  });

  it('returns 400 for invalid data', async () => {
    const cookie = await loginAs('traveller');
    const res = await request(app).patch('/api/users/me').set('Cookie', cookie).send({ avatarUrl: 'not a url' });
    expect(res.status).toBe(400);
  });
});

describe('PATCH /api/users/me/password', () => {
  it('changes the password when the current one is right', async () => {
    const cookie = await loginAs('traveller');
    const res = await request(app)
      .patch('/api/users/me/password')
      .set('Cookie', cookie)
      .send({ currentPassword: 'password123', newPassword: 'newpassword1' });
    expect(res.status).toBe(200);
    const login = await request(app).post('/api/auth/login').send({ email: 'traveller@example.com', password: 'newpassword1' });
    expect(login.status).toBe(200);
  });

  it('rejects a wrong current password', async () => {
    const cookie = await loginAs('traveller');
    const res = await request(app)
      .patch('/api/users/me/password')
      .set('Cookie', cookie)
      .send({ currentPassword: 'wrongpass1', newPassword: 'newpassword1' });
    expect(res.status).toBe(400);
  });

  it('requires login', async () => {
    const res = await request(app).patch('/api/users/me/password').send({ currentPassword: 'a', newPassword: 'newpassword1' });
    expect(res.status).toBe(401);
  });
});
