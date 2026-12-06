import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { createHmac } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';

const serverDir = new URL('../../server/', import.meta.url);
const mongoose = createRequire(new URL('package.json', serverDir))('mongoose');

const env = Object.fromEntries(
  readFileSync(new URL('.env', serverDir), 'utf8')
    .split(/\r?\n/)
    .filter((line) => line.includes('='))
    .map((line) => [line.slice(0, line.indexOf('=')), line.slice(line.indexOf('=') + 1)])
);

const WEB = 'http://localhost:5173';
const API = 'http://localhost:5000/api';
const SECRET = 'e2e_secret';
const stamp = Date.now().toString(36);
const photo = 'https://images.unsplash.com/photo-1544551763-46a013bb70d5';
const day = (n) => new Date(Date.now() + n * 86400000).toISOString().slice(0, 10);
const children = [];

const isUp = (url) => fetch(url).then((r) => r.ok || r.status < 500).catch(() => false);
const waitUp = async (url) => {
  for (let i = 0; i < 60; i += 1) {
    if (await isUp(url)) return;
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error(`${url} did not start`);
};
const step = (text) => console.log(`ok  ${text}`);

const fakeRazorpay = createServer((req, res) => {
  let body = '';
  req.on('data', (chunk) => (body += chunk));
  req.on('end', () => {
    res.setHeader('content-type', 'application/json');
    res.end(JSON.stringify({ id: `order_E2E${Date.now()}`, amount: JSON.parse(body || '{}').amount, currency: 'INR' }));
  });
});

const startServices = async () => {
  if (!(await isUp(`${API}/health`))) {
    fakeRazorpay.listen(5055);
    children.push(
      spawn(process.execPath, ['src/server.js'], {
        cwd: serverDir,
        stdio: 'ignore',
        env: { ...process.env, RAZORPAY_KEY_ID: 'rzp_test_e2e', RAZORPAY_KEY_SECRET: SECRET, RAZORPAY_BASE_URL: 'http://localhost:5055' },
      })
    );
    await waitUp(`${API}/health`);
  }
  if (!(await isUp(WEB))) {
    children.push(spawn(process.execPath, ['node_modules/vite/bin/vite.js', '--port', '5173'], { cwd: new URL('../', import.meta.url), stdio: 'ignore' }));
    await waitUp(WEB);
  }
};

const stop = async () => {
  children.forEach((child) => child.kill());
  fakeRazorpay.close();
  await mongoose.disconnect();
};

const newPage = async (browser) => {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
  await context.addInitScript(() => sessionStorage.setItem('introSeen', '1'));
  const page = await context.newPage();
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(String(e)));
  page.on('console', (m) => {
    if (m.type() === 'error' && !/status of 4\d\d|Failed to load resource/.test(m.text())) page.errors.push(m.text());
  });
  await page.exposeFunction('signPayment', (orderId, paymentId) => createHmac('sha256', SECRET).update(`${orderId}|${paymentId}`).digest('hex'));
  await page.route('https://checkout.razorpay.com/v1/checkout.js', (route) =>
    route.fulfill({
      contentType: 'text/javascript',
      body: `window.Razorpay = function (o) { this.open = async () => { const id = 'pay_E2E' + Date.now(); o.handler({ razorpay_order_id: o.order_id, razorpay_payment_id: id, razorpay_signature: await window.signPayment(o.order_id, id) }); }; this.on = () => {}; };`,
    })
  );
  return page;
};

const logIn = async (page, email, password) => {
  await page.goto(`${WEB}/login`);
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password').fill(password);
  await page.getByRole('button', { name: /log in/i }).click();
  await page.waitForURL((url) => !url.pathname.startsWith('/login'));
};

const run = async () => {
  await startServices();
  await mongoose.connect(env.MONGO_URI);
  const db = mongoose.connection;
  const browser = await chromium.launch();
  const admin = await newPage(browser);
  const provider = await newPage(browser);
  const traveller = await newPage(browser);
  const destinationName = `Kutch ${stamp}`;
  const packageTitle = `Rann Tent Stay ${stamp}`;
  const email = `anita.${stamp}@example.com`;

  await logIn(admin, 'admin@stayflow.com', env.SEED_ADMIN_PASSWORD);
  await admin.goto(`${WEB}/admin/destinations/new`);
  await admin.getByLabel('Name', { exact: true }).fill(destinationName);
  await admin.getByLabel('Category').selectOption('adventure');
  await admin.getByLabel('State').fill('Gujarat');
  await admin.getByLabel('Best time to visit').fill('November to February');
  await admin.getByLabel('Description').fill('White salt desert, handicraft villages and clear winter nights near the border.');
  await admin.getByLabel('Latitude').fill('23.73');
  await admin.getByLabel('Longitude').fill('69.86');
  await admin.getByLabel('Image URLs (one per line)').fill(photo);
  await admin.getByRole('button', { name: 'Create destination' }).click();
  await admin.waitForURL(/\/admin\/destinations$/);
  step('admin added a destination');

  await logIn(provider, 'provider@stayflow.com', env.SEED_PROVIDER_PASSWORD);
  await provider.goto(`${WEB}/partner/packages/new`);
  await provider.getByLabel('Title').fill(packageTitle);
  await provider.getByLabel('Destination').selectOption({ label: destinationName });
  await provider.getByLabel('Price in rupees').fill('3500');
  await provider.getByLabel('Capacity (guests)').fill('4');
  await provider.getByLabel('Description').fill('Tent stay at the white desert with dinner and sunrise views over the salt flats.');
  await provider.getByLabel('Inclusions (one per line)').fill('Dinner\nBreakfast');
  await provider.getByLabel('Image URLs (one per line)').fill(photo);
  await provider.getByLabel('Save as').selectOption('published');
  await provider.getByRole('button', { name: 'Create package' }).click();
  await provider.waitForURL(/\/partner\/packages$/);
  step('provider created and published a package');

  await traveller.goto(`${WEB}/register`);
  await traveller.getByLabel('Full name').fill('Anita Rao');
  await traveller.getByLabel('Email').fill(email);
  await traveller.getByLabel('Password').fill('password123');
  await traveller.getByRole('button', { name: /create account|sign up|register/i }).click();
  await traveller.waitForURL((url) => url.pathname === '/verify-email');
  await db.collection('users').updateOne({ email }, { $set: { emailVerified: true } });
  await traveller.goto(`${WEB}/traveller`);
  await traveller.waitForURL((url) => url.pathname.startsWith('/traveller'));
  step('traveller registered and verified');

  await traveller.goto(`${WEB}/traveller/trips/new`);
  await traveller.getByLabel('Trip name').fill(`Kutch in winter ${stamp}`);
  await traveller.getByLabel('Destination').selectOption({ label: destinationName });
  await traveller.getByLabel('Start date').fill(day(40));
  await traveller.getByLabel('End date').fill(day(42));
  await traveller.getByRole('button', { name: 'Create trip' }).click();
  await traveller.waitForURL(/\/traveller\/trips\/[a-f0-9]+$/);
  const addItem = async (dayNumber, title) => {
    await traveller.getByRole('button', { name: new RegExp(`^Day ${dayNumber} `) }).click();
    await traveller.getByLabel('Activity').fill(title);
    await traveller.getByRole('button', { name: 'Add', exact: true }).click();
    await traveller.getByText(title, { exact: true }).waitFor();
  };
  await addItem(1, 'Reach Bhuj');
  await addItem(1, 'White desert at sunset');
  await addItem(2, 'Hodka village visit');
  await addItem(3, 'Kala Dungar viewpoint');
  await traveller.getByRole('button', { name: /^Day 1 / }).click();
  await traveller.getByRole('button', { name: 'Move up' }).nth(1).click();
  const titles = async () => traveller.locator('div.card div.flex-1 > b').allInnerTexts();
  await traveller.waitForFunction(() => document.querySelector('div.card div.flex-1 > b')?.textContent === 'White desert at sunset');
  assert.deepEqual(await titles(), ['White desert at sunset', 'Reach Bhuj']);
  await traveller.reload();
  await traveller.getByRole('button', { name: /^Day 1 / }).click();
  await traveller.getByText('Reach Bhuj', { exact: true }).waitFor();
  assert.deepEqual(await titles(), ['White desert at sunset', 'Reach Bhuj']);
  step('trip with a 3 day itinerary, reorder survives a refresh');

  const pkg = await db.collection('packages').findOne({ title: packageTitle });
  await traveller.goto(`${WEB}/packages/${pkg._id}/book?start=${day(40)}&end=${day(42)}&guests=2`);
  await traveller.getByLabel('Special requests (optional)').fill('Ground floor tent please');
  await traveller.getByRole('button', { name: 'Continue to payment' }).click();
  await traveller.waitForURL(/\/pay$/);
  await traveller.getByRole('button', { name: /^Pay/ }).click();
  await traveller.waitForURL(/\/confirmed$/);
  const booking = await db.collection('bookings').findOne({ package: pkg._id });
  assert.equal(booking.paymentStatus, 'paid');
  assert.match(booking.bookingRef, /^SF-\d{4}-\d{6}$/);
  step(`traveller booked ${booking.bookingRef} and paid in test mode`);

  await provider.goto(`${WEB}/partner/bookings?status=pending`);
  await provider.locator('tbody tr', { hasText: booking.bookingRef }).getByRole('button', { name: 'Confirm' }).click();
  await provider.getByText('Booking confirmed').waitFor();
  assert.equal((await db.collection('bookings').findOne({ _id: booking._id })).status, 'confirmed');
  step('provider confirmed the booking');

  await db.collection('bookings').updateOne({ _id: booking._id }, { $set: { startDate: new Date(Date.now() - 4 * 86400000), endDate: new Date(Date.now() - 2 * 86400000) } });
  await provider.goto(`${WEB}/partner/bookings?status=confirmed`);
  await provider.locator('tbody tr', { hasText: booking.bookingRef }).getByRole('button', { name: 'Mark completed' }).click();
  await provider.getByText('Booking marked completed').waitFor();
  assert.equal((await db.collection('bookings').findOne({ _id: booking._id })).status, 'completed');
  step('provider marked it completed');

  await traveller.goto(`${WEB}/traveller/bookings?status=completed`);
  await traveller.locator('tbody tr', { hasText: booking.bookingRef }).getByRole('link', { name: 'Write a review' }).click();
  await traveller.getByRole('radio', { name: '5 stars' }).click();
  await traveller.locator('textarea').fill('Tents were warm and dinner was good.');
  await traveller.getByRole('button', { name: 'Post review' }).click();
  await traveller.waitForURL(/\/packages\//);
  await traveller.getByText('Tents were warm and dinner was good.').waitFor();
  const rated = await db.collection('packages').findOne({ _id: pkg._id });
  assert.equal(rated.avgRating, 5);
  assert.equal(rated.reviewCount, 1);
  step('traveller reviewed, package rating is now 5.0');

  const asTraveller = traveller.context().request;
  const blocked = [
    await asTraveller.post(`${API}/packages`, { data: { title: 'Not allowed' } }),
    await asTraveller.get(`${API}/bookings/provider`),
    await asTraveller.get(`${API}/admin/stats`),
  ];
  assert.deepEqual(blocked.map((r) => r.status()), [403, 403, 403]);
  step('traveller calling provider and admin routes gets 403');

  for (const [name, page] of [['admin', admin], ['provider', provider], ['traveller', traveller]]) {
    assert.deepEqual(page.errors, [], `console errors for ${name}`);
  }
  step('no console errors');

  await browser.close();
};

run()
  .then(async () => {
    await stop();
    console.log('demo flow passed');
    process.exit(0);
  })
  .catch(async (err) => {
    console.error('demo flow failed:', err.message);
    await stop();
    process.exit(1);
  });
