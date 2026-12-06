const mongoose = require('mongoose');
const connectDB = require('./src/config/db');
const User = require('./src/models/User');
const Destination = require('./src/models/Destination');
const Package = require('./src/models/Package');
const Trip = require('./src/models/Trip');
const ItineraryItem = require('./src/models/ItineraryItem');
const Booking = require('./src/models/Booking');
const Review = require('./src/models/Review');
const Wishlist = require('./src/models/Wishlist');
const Coupon = require('./src/models/Coupon');
const { recalculate } = require('./src/services/reviewService');
const { priceBreakdown } = require('./src/utils/pricing');
const data = require('./seedData');
const fs = require('fs');
const path = require('path');

const accounts = [
  { name: 'StayFlow Admin', email: 'admin@stayflow.com', role: 'admin', passwordKey: 'SEED_ADMIN_PASSWORD' },
  { name: 'Coastal Stays', email: 'provider@stayflow.com', role: 'provider', passwordKey: 'SEED_PROVIDER_PASSWORD' },
  { name: 'Himalayan Trails', email: 'provider2@stayflow.com', role: 'provider', passwordKey: 'SEED_PROVIDER_PASSWORD' },
  { name: 'Priya Sharma', email: 'traveller@stayflow.com', role: 'traveller', passwordKey: 'SEED_TRAVELLER_PASSWORD' },
  { name: 'Rahul Mehta', email: 'traveller2@stayflow.com', role: 'traveller', passwordKey: 'SEED_TRAVELLER_PASSWORD' },
  { name: 'Neha Iyer', email: 'traveller3@stayflow.com', role: 'traveller', passwordKey: 'SEED_TRAVELLER_PASSWORD' },
  ...data.extraProviders.map(([name, email]) => ({ name, email, role: 'provider', passwordKey: 'SEED_PROVIDER_PASSWORD' })),
  ...data.travellerNames.map((name, i) => ({ name, email: `traveller${i + 4}@stayflow.com`, role: 'traveller', passwordKey: 'SEED_TRAVELLER_PASSWORD' })),
];

const photoTerms = { stay: 'hotel', tour: 'travel', activity: 'adventure' };
const cacheFile = path.join(__dirname, '.photo-cache.json');
const searches = new Map(fs.existsSync(cacheFile) ? Object.entries(JSON.parse(fs.readFileSync(cacheFile, 'utf8'))) : []);

const searchPhotos = async (query) => {
  if (!process.env.UNSPLASH_ACCESS_KEY) return [];
  if (!searches.has(query)) {
    const url = `https://api.unsplash.com/search/photos?per_page=12&orientation=landscape&query=${encodeURIComponent(query)}`;
    const response = await fetch(url, { headers: { Authorization: `Client-ID ${process.env.UNSPLASH_ACCESS_KEY}` } }).catch(() => null);
    const body = response && response.ok ? await response.json() : { results: [] };
    const urls = body.results.map((photo) => photo.urls.regular);
    if (urls.length) searches.set(query, urls);
    else return [];
    fs.writeFileSync(cacheFile, JSON.stringify(Object.fromEntries(searches)));
  }
  return searches.get(query);
};

const img = (...names) => names.map((n) => `/images/${n}.jpg`);

const destinations = [
  {
    name: 'Goa', location: { lat: 15.4989, lng: 73.8278 }, state: 'Goa', category: 'beach', bestTimeToVisit: 'November to February',
    description: 'Long beaches from Candolim to Palolem, Portuguese lanes in Panaji and beach shacks that serve fresh seafood until late.',
    imageUrls: img('goa', 'lifeguard'),
  },
  {
    name: 'Manali', location: { lat: 32.2432, lng: 77.1892 }, state: 'Himachal Pradesh', category: 'mountain', bestTimeToVisit: 'October to June',
    description: 'A river valley town below the Rohtang pass. Pine forests, snow in winter, and Solang valley for paragliding in summer.',
    imageUrls: img('manali', 'river'),
  },
  {
    name: 'Ladakh', location: { lat: 34.1526, lng: 77.5771 }, state: 'Ladakh', category: 'adventure', bestTimeToVisit: 'May to September',
    description: 'High desert, monasteries and some of the highest motorable roads in the world. The passes open from late May.',
    imageUrls: img('ladakh'),
  },
  {
    name: 'Jaipur', location: { lat: 26.9124, lng: 75.7873 }, state: 'Rajasthan', category: 'heritage', bestTimeToVisit: 'October to March',
    description: 'The pink city. Hawa Mahal, Amber Fort, bazaars for block prints and jewellery, and dal baati in every lane.',
    imageUrls: img('jaipur'),
  },
  {
    name: 'Udaipur', location: { lat: 24.5854, lng: 73.7125 }, state: 'Rajasthan', category: 'heritage', bestTimeToVisit: 'September to March',
    description: 'City of lakes. The City Palace rises above Lake Pichola, with havelis, boat rides and rooftop dinners at sunset.',
    imageUrls: img('udaipur', 'udaipur-lakes'),
  },
  {
    name: 'Rishikesh', location: { lat: 30.0869, lng: 78.2676 }, state: 'Uttarakhand', category: 'adventure', bestTimeToVisit: 'September to June',
    description: 'Rafting on the Ganga, riverside camps, yoga ashrams and the evening aarti at Triveni Ghat.',
    imageUrls: img('river'),
  },
  {
    name: 'Kochi', location: { lat: 9.9312, lng: 76.2673 }, state: 'Kerala', category: 'city', bestTimeToVisit: 'October to March',
    description: 'A port city with Chinese fishing nets, Fort Kochi cafes and the starting point for houseboats on the Alleppey backwaters.',
    imageUrls: img('kerala', 'backwaters'),
  },
];

const packages = [
  {
    owner: 'provider@stayflow.com', destination: 'Goa', type: 'stay', title: 'Ocean View Villa', price: 4200, capacity: 4,
    description: 'A beachfront villa with a private pool and a sea-view deck, five minutes on foot from Candolim beach. Two bedrooms and a full kitchen.',
    inclusions: ['Private pool', 'Breakfast', 'Wi-Fi', 'Free parking', 'Air conditioning', 'Airport pickup'],
    imageUrls: img('villa', 'infinity-pool', 'bedroom', 'living'), status: 'published',
  },
  {
    owner: 'provider@stayflow.com', destination: 'Goa', type: 'stay', title: 'Palolem Beach Huts', price: 1900, capacity: 2,
    description: 'Wooden huts a few steps from the sand at Palolem. Sea view from the porch, a simple breakfast and a hammock.',
    inclusions: ['Sea view', 'Wi-Fi', 'Breakfast', 'Hammock'],
    imageUrls: img('beach-huts'), status: 'paused',
  },
  {
    owner: 'provider@stayflow.com', destination: 'Goa', type: 'stay', title: 'Fontainhas Heritage Rooms', price: 2800, capacity: 2,
    description: 'Four rooms in a restored Portuguese house in the Fontainhas quarter of Panaji. Tiled floors, high ceilings and a courtyard.',
    inclusions: ['Wi-Fi', 'Breakfast', 'Air conditioning'],
    imageUrls: img('heritage-room', 'bedroom'), status: 'published',
  },
  {
    owner: 'provider@stayflow.com', destination: 'Goa', type: 'tour', title: 'Old Goa Churches and Spice Farm', price: 3200, capacity: 12, durationDays: 1,
    description: 'A day tour of the Basilica of Bom Jesus and Se Cathedral, followed by a spice plantation walk and a Goan lunch.',
    inclusions: ['Guide', 'Lunch', 'Entry tickets', 'Hotel pickup'],
    imageUrls: img('goa'), status: 'published',
  },
  {
    owner: 'provider@stayflow.com', destination: 'Udaipur', type: 'tour', title: 'Lakes of Udaipur', price: 12900, capacity: 10, durationDays: 3,
    description: 'Three days around Udaipur: City Palace, a sunset boat ride on Lake Pichola, Sajjangarh and a day trip to Kumbhalgarh.',
    inclusions: ['2 nights in a haveli', 'Breakfast and dinner', 'Boat ride', 'Private car', 'Guide'],
    imageUrls: img('udaipur-lakes', 'udaipur'), status: 'published',
  },
  {
    owner: 'provider@stayflow.com', destination: 'Udaipur', type: 'stay', title: 'Lake Pichola Haveli Stay', price: 3500, capacity: 3,
    description: 'A family-run haveli on the Pichola waterfront. Rooms open to the lake, and the rooftop restaurant looks at the City Palace.',
    inclusions: ['Lake view', 'Breakfast', 'Rooftop dinner', 'Wi-Fi'],
    imageUrls: img('udaipur', 'heritage-room'), status: 'published',
  },
  {
    owner: 'provider@stayflow.com', destination: 'Jaipur', type: 'activity', title: 'Amber Fort and Old City Walk', price: 1500, capacity: 15, durationDays: 1,
    description: 'A morning at Amber Fort, then a walk through the old city bazaars to Hawa Mahal with a local guide.',
    inclusions: ['Guide', 'Entry tickets', 'Chai stop'],
    imageUrls: img('jaipur'), status: 'published',
  },
  {
    owner: 'provider@stayflow.com', destination: 'Kochi', type: 'stay', title: 'Alleppey Houseboat Overnight', price: 7500, capacity: 4,
    description: 'An overnight stay on a traditional kettuvallam houseboat on the Vembanad backwaters, with a cook on board.',
    inclusions: ['Meals', 'Air conditioning', 'Cook on board', 'Sunset cruise'],
    imageUrls: img('backwaters', 'kerala'), status: 'published',
  },
  {
    owner: 'provider@stayflow.com', destination: 'Kochi', type: 'activity', title: 'Fort Kochi Heritage Walk', price: 900, capacity: 12, durationDays: 1,
    description: 'A two-hour walk through Fort Kochi: Chinese fishing nets, Jew Town, St Francis Church and a tea stop at a spice market.',
    inclusions: ['Guide', 'Tea and snacks'],
    imageUrls: img('kerala'), status: 'draft',
  },
  {
    owner: 'provider2@stayflow.com', destination: 'Manali', type: 'stay', title: 'Pine Forest Cabin', price: 3600, capacity: 4,
    description: 'A timber cabin between the pines in Old Manali with a wood heater, a fireplace and a deck that faces the snow peaks.',
    inclusions: ['Fireplace', 'Breakfast', 'Wi-Fi', 'Free parking'],
    imageUrls: img('cabin', 'manali'), status: 'published',
  },
  {
    owner: 'provider2@stayflow.com', destination: 'Manali', type: 'activity', title: 'Solang Paragliding', price: 2500, capacity: 8, durationDays: 1,
    description: 'A tandem paraglide from the Solang valley ridge with a certified pilot. About 15 minutes in the air.',
    inclusions: ['Certified pilot', 'Safety gear', 'Photos', 'Transfer from Manali'],
    imageUrls: img('paragliding'), status: 'published',
  },
  {
    owner: 'provider2@stayflow.com', destination: 'Ladakh', type: 'tour', title: 'Manali to Leh Bike Expedition', price: 32000, capacity: 8, durationDays: 7,
    description: 'Seven days on Royal Enfield bikes over Rohtang, Baralacha La and Tanglang La, with a backup vehicle and a mechanic.',
    inclusions: ['Bike and fuel', 'Backup vehicle', 'Camps and guesthouses', 'All meals', 'Permits'],
    imageUrls: img('ladakh'), status: 'published',
  },
  {
    owner: 'provider2@stayflow.com', destination: 'Ladakh', type: 'stay', title: 'Pangong Lake Camp', price: 2400, capacity: 4,
    description: 'Tents on the shore of Pangong Tso with a heater, bedding and a shared dining tent. Open from May to September.',
    inclusions: ['Dinner', 'Breakfast', 'Heater', 'Lakeside view'],
    imageUrls: img('ladakh', 'river'), status: 'draft',
  },
  {
    owner: 'provider2@stayflow.com', destination: 'Rishikesh', type: 'activity', title: 'Ganga Rafting from Shivpuri', price: 1200, capacity: 10, durationDays: 1,
    description: 'A 16 km rafting run from Shivpuri to Rishikesh over grade 2 and 3 rapids, with a guide and a cliff jump stop.',
    inclusions: ['Guide', 'Life jacket and helmet', 'Lunch', 'Transfer'],
    imageUrls: img('river'), status: 'published',
  },
  {
    owner: 'provider2@stayflow.com', destination: 'Rishikesh', type: 'stay', title: 'Riverside Camp Rishikesh', price: 2200, capacity: 6,
    description: 'Swiss tents on a private stretch of beach on the Ganga above Rishikesh, with a bonfire and yoga in the morning.',
    inclusions: ['Breakfast', 'Dinner', 'Bonfire', 'Morning yoga'],
    imageUrls: img('river', 'manali'), status: 'published',
  },
];

const daysFromNow = (days) => {
  const d = new Date();
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + days));
};

const trips = [
  {
    title: 'Goa Beach Escape', destination: 'Goa', startOffset: 30, endOffset: 33, travellersCount: 2,
    notes: 'Book the villa for all four nights.',
    items: [
      [1, '14:00', 'Check in at Ocean View Villa', 'Candolim', ''],
      [1, '17:30', 'Sunset at Fort Aguada', 'Sinquerim', 'Carry water'],
      [1, '20:00', 'Dinner at a Baga beach shack', 'Baga', ''],
      [2, '09:30', 'Old Goa churches', 'Old Goa', 'Basilica of Bom Jesus first'],
      [2, '13:00', 'Lunch at a spice farm', 'Ponda', ''],
      [2, '18:00', 'Walk through Fontainhas', 'Panaji', ''],
      [3, '08:00', 'Drive to Palolem', 'South Goa', ''],
      [3, '11:00', 'Kayaking in the bay', 'Palolem', ''],
      [4, '10:00', 'Late breakfast and check out', 'Candolim', ''],
    ],
  },
  {
    title: 'Manali in Winter', destination: 'Manali', startOffset: 75, endOffset: 79, travellersCount: 3,
    notes: '',
    items: [
      [1, '15:00', 'Check in at Pine Forest Cabin', 'Old Manali', ''],
      [2, '09:00', 'Solang valley and paragliding', 'Solang', ''],
      [3, '10:00', 'Hadimba temple and Mall Road', 'Manali', ''],
    ],
  },
];


const explicitBookings = [
  { who: 'traveller@stayflow.com', title: 'Ocean View Villa', from: 20, to: 24, guests: 2, status: 'pending', pay: 'paid', paymentId: 'pay_TEST8F3K2' },
  { who: 'traveller@stayflow.com', title: 'Pine Forest Cabin', from: 60, to: 64, guests: 3, status: 'confirmed', pay: 'paid', paymentId: 'pay_TEST4M7Q1' },
  { who: 'traveller@stayflow.com', title: 'Lakes of Udaipur', from: -45, to: -43, guests: 2, status: 'completed', pay: 'paid', paymentId: 'pay_TEST2B9X5', review: { rating: 5, comment: 'The lake view from the room was worth the trip. Host helped us with a boat ride at sunset.' } },
  { who: 'traveller@stayflow.com', title: 'Fontainhas Heritage Rooms', from: 40, to: 42, guests: 2, status: 'cancelled', pay: 'refunded', paymentId: 'pay_TEST6C1L8', reason: 'Dates changed at work' },
  { who: 'traveller@stayflow.com', title: 'Solang Paragliding', from: 15, to: 15, guests: 2, status: 'rejected', pay: 'refunded', paymentId: 'pay_TEST3D5N2', reason: 'Paragliding is closed that week because of snow' },
  { who: 'traveller@stayflow.com', title: 'Amber Fort and Old City Walk', from: 12, to: 12, guests: 2, status: 'pending', pay: 'unpaid' },
  { who: 'traveller2@stayflow.com', title: 'Ocean View Villa', from: 5, to: 7, guests: 2, status: 'pending', pay: 'paid', paymentId: 'pay_TEST9H2K7' },
  { who: 'traveller2@stayflow.com', title: 'Ganga Rafting from Shivpuri', from: 25, to: 25, guests: 4, status: 'confirmed', pay: 'paid', paymentId: 'pay_TEST1J8R3' },
  { who: 'traveller3@stayflow.com', title: 'Ocean View Villa', from: 10, to: 12, guests: 2, status: 'confirmed', pay: 'paid', paymentId: 'pay_TEST7P4T6' },
  { who: 'traveller3@stayflow.com', title: 'Ocean View Villa', from: -20, to: -17, guests: 3, status: 'completed', pay: 'paid', paymentId: 'pay_TEST5V3W9', review: { rating: 4, comment: 'Clean villa and a short walk to the beach. Wi-Fi was slow in the evenings.' } },
  { who: 'traveller3@stayflow.com', title: 'Alleppey Houseboat Overnight', from: -12, to: -10, guests: 2, status: 'completed', pay: 'paid', paymentId: 'pay_TEST8Z6Y4', review: { rating: 5, comment: 'Dinner on the deck at night was the best part. Staff was quiet and helpful.' } },
];

const vocabulary = ['Pool', 'Breakfast', 'Wi-Fi', 'Parking', 'Air conditioning', 'Lake view', 'Sea view', 'Mountain view', 'Pickup', 'Guide'];
const amenitiesFrom = (inclusions) => vocabulary.filter((v) => inclusions.some((i) => i.toLowerCase().includes(v.toLowerCase())));

const allDestinations = [
  ...destinations,
  ...data.destinations.map(([name, state, category, bestTimeToVisit, lat, lng, description, photo]) => ({
    name, state, category, bestTimeToVisit, description, location: { lat, lng }, imageUrls: img(photo),
  })),
];

const allPackages = [
  ...packages,
  ...data.packages.map(([, destination, type, title, price, capacity, durationDays, description, inclusions], i) => {
    const category = data.destinations.find((d) => d[0] === destination)?.[2] || allDestinations.find((d) => d.name === destination).category;
    return {
      owner: data.extraProviders[data.providerOf[destination]][1], destination, type, title, price, capacity, durationDays, description, inclusions,
      imageUrls: data.fallbackPhotos[category][type], status: 'published',
    };
  }),
];

const coupons = [
  { code: 'FIRSTTRIP', type: 'percent', value: 15, maxDiscount: 1500, description: '15% off your first trip, up to Rs 1,500' },
  { code: 'MONSOON15', type: 'percent', value: 15, description: '15% off monsoon bookings' },
  { code: 'WEEKEND500', type: 'flat', value: 500, description: 'Flat Rs 500 off' },
];

const mulberry = (seed) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

const historyFor = (status, traveller, provider, from, to) => {
  const history = [{ status: 'pending', by: traveller, at: daysFromNow(from - 10) }];
  if (['confirmed', 'completed'].includes(status)) history.push({ status: 'confirmed', by: provider, at: daysFromNow(from - 8) });
  if (status === 'completed') history.push({ status: 'completed', by: provider, at: daysFromNow(to + 1) });
  if (status === 'rejected') history.push({ status: 'rejected', by: provider, at: daysFromNow(from - 9) });
  if (status === 'cancelled') history.push({ status: 'cancelled', by: traveller, at: daysFromNow(from - 20) });
  return history;
};

const seed = async () => {
  for (const account of accounts) {
    if (!process.env[account.passwordKey]) {
      throw new Error(`${account.passwordKey} is not set in .env`);
    }
  }

  await connectDB();

  await Review.deleteMany({});
  await Wishlist.deleteMany({});
  await Booking.deleteMany({});
  await ItineraryItem.deleteMany({});
  await Trip.deleteMany({});
  await Package.deleteMany({});
  await Destination.deleteMany({});
  await Coupon.deleteMany({});
  await User.deleteMany({ email: { $in: accounts.map((a) => a.email) } });

  const users = {};
  const madeUsers = await Promise.all(accounts.map(({ passwordKey, ...account }) => User.create({ ...account, password: process.env[passwordKey] })));
  madeUsers.forEach((user) => { users[user.email] = user; });
  console.log(`Created ${accounts.length} users`);

  await Coupon.insertMany(coupons);
  const couponDocs = await Coupon.find({});
  console.log(`Created ${couponDocs.length} coupons`);

  const created = {};
  let photosFound = 0;
  for (const item of allDestinations) {
    const slug = item.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const photos = (await searchPhotos(`${item.name} ${item.state} India`)).slice(0, 3);
    if (photos.length) photosFound += 1;
    created[item.name] = await Destination.create({ ...item, imageUrls: photos.length ? photos : item.imageUrls, slug, createdBy: users['admin@stayflow.com']._id });
  }

  const groupCount = {};
  const packageDocs = [];
  for (const [index, { owner, destination, ...item }] of allPackages.entries()) {
    const category = created[destination].category;
    const group = `${category} ${item.type}`;
    const position = groupCount[group] || 0;
    groupCount[group] = position + 1;
    const pool = await searchPhotos(`${data.photoQuery[category]} ${photoTerms[item.type]}`);
    const photos = pool.length ? pool.slice((position * 3) % Math.max(pool.length - 2, 1)).slice(0, 3) : [];
    if (photos.length) photosFound += 1;
    packageDocs.push({
      ...item,
      imageUrls: photos.length ? photos : item.imageUrls,
      amenities: amenitiesFrom(item.inclusions),
      instantBooking: index % 3 === 0,
      freeCancellation: index % 2 === 0,
      cleaningFee: item.type === 'stay' ? Math.round((item.price * 0.06) / 100) * 100 : 0,
      priceUnit: item.type === 'stay' ? 'per night' : 'per person',
      provider: users[owner]._id,
      destination: created[destination]._id,
    });
  }
  const createdPackages = await Package.insertMany(packageDocs);
  console.log(`Created ${allDestinations.length} destinations and ${createdPackages.length} packages`);
  console.log(process.env.UNSPLASH_ACCESS_KEY ? `Unsplash photos used for ${photosFound} items` : 'UNSPLASH_ACCESS_KEY not set, kept the local photos');

  const tripList = [
    ...trips.map((t) => ({ ...t, who: 'traveller@stayflow.com' })),
    ...data.tripPlans.map(({ start, end, count, who, ...t }) => ({ ...t, startOffset: start, endOffset: end, travellersCount: count, notes: '', who: `traveller${who}@stayflow.com` })),
  ];
  for (const { destination, startOffset, endOffset, items, who, ...fields } of tripList) {
    const trip = await Trip.create({
      ...fields,
      startDate: daysFromNow(startOffset),
      endDate: daysFromNow(endOffset),
      user: users[who]._id,
      destination: created[destination]._id,
    });
    const counts = {};
    for (const [dayNumber, time, title, location, notes] of items) {
      counts[dayNumber] = (counts[dayNumber] || 0) + 1;
      await ItineraryItem.create({ trip: trip._id, dayNumber, order: counts[dayNumber], time, title, location, notes });
    }
  }
  console.log(`Created ${tripList.length} trips`);

  const byTitle = Object.fromEntries(createdPackages.map((p) => [p.title, p]));
  const providerById = Object.fromEntries(Object.values(users).map((u) => [String(u._id), u]));
  const rand = mulberry(2026);
  const pick = (list) => list[Math.floor(rand() * list.length)];
  const holds = [];
  const bookingDocs = [];
  const reviewDocs = [];
  let refNumber = 142;

  const priceFor = (pkg, from, to, guests, coupon) => {
    const nights = Math.round((daysFromNow(to) - daysFromNow(from)) / 86400000);
    const base = pkg.type === 'stay' ? pkg.price * nights : pkg.price * guests;
    return priceBreakdown({ base, cleaningFee: pkg.type === 'stay' ? pkg.cleaningFee : 0, coupon });
  };

  const addBooking = (item, pkg, traveller, price, extra = {}) => {
    const provider = providerById[String(pkg.provider)];
    const _id = new mongoose.Types.ObjectId();
    bookingDocs.push({
      _id,
      bookingRef: `SF-${new Date().getFullYear()}-${String(refNumber).padStart(6, '0')}`,
      startDate: daysFromNow(item.from),
      endDate: daysFromNow(item.to),
      guests: item.guests,
      unitPrice: pkg.price,
      ...price,
      status: item.status,
      paymentStatus: item.pay,
      razorpayOrderId: item.paymentId ? item.paymentId.replace('pay_', 'order_') : undefined,
      razorpayPaymentId: item.paymentId,
      cancelReason: item.reason,
      statusHistory: historyFor(item.status, traveller._id, provider._id, item.from, item.to),
      traveller: traveller._id,
      package: pkg._id,
      provider: provider._id,
      createdAt: daysFromNow(Math.min(item.from - 10, -1)),
      ...extra,
    });
    if (['pending', 'confirmed', 'completed'].includes(item.status)) {
      holds.push({ pkg: String(pkg._id), from: item.from, to: item.to, guests: item.guests, who: String(traveller._id), stay: pkg.type === 'stay' });
    }
    refNumber += 7;
    return _id;
  };

  const reviewOf = (pkg, traveller, bookingId, to, rating, comment) => {
    reviewDocs.push({ rating, comment, user: traveller._id, package: pkg._id, booking: bookingId, createdAt: daysFromNow(to + 2) });
  };

  for (const item of explicitBookings) {
    const pkg = byTitle[item.title];
    const traveller = users[item.who];
    const id = addBooking(item, pkg, traveller, priceFor(pkg, item.from, item.to, item.guests, null));
    if (item.review) reviewOf(pkg, traveller, id, item.to, item.review.rating, item.review.comment);
  }

  const travellers = accounts.filter((a) => a.role === 'traveller').map((a) => users[a.email]);
  const bookable = createdPackages.filter((p) => p.status === 'published');
  const mainHost = bookable.filter((p) => String(p.provider) === String(users['provider@stayflow.com']._id));
  const overlaps = (a, from, to, stay) => (stay ? a.from < to && a.to > from : a.from <= to && a.to >= from);

  let generated = 0;
  for (let attempt = 0; attempt < 2000 && generated < 320; attempt += 1) {
    const pkg = rand() < 0.4 ? pick(mainHost) : pick(bookable);
    const traveller = pick(travellers);
    const from = Math.floor(rand() * 270) - 180;
    const to = pkg.type === 'stay' ? from + 1 + Math.floor(rand() * 4) : from + pkg.durationDays - 1;
    const guests = 1 + Math.floor(rand() * Math.min(pkg.capacity, 4));
    const stay = pkg.type === 'stay';

    const clash = holds.filter((h) => h.pkg === String(pkg._id) && overlaps(h, from, to, stay));
    if (clash.some((h) => h.who === String(traveller._id)) || clash.reduce((sum, h) => sum + h.guests, 0) + guests > pkg.capacity) continue;

    let status;
    const r = rand();
    if (to < 0) status = r < 0.76 ? 'completed' : r < 0.9 ? 'cancelled' : 'rejected';
    else if (from <= 0) status = 'confirmed';
    else status = r < 0.35 ? 'pending' : r < 0.85 ? 'confirmed' : r < 0.95 ? 'cancelled' : 'rejected';

    let pay;
    if (['confirmed', 'completed'].includes(status)) pay = 'paid';
    else if (status === 'pending') pay = rand() < 0.65 ? 'paid' : 'unpaid';
    else pay = rand() < 0.65 ? 'refunded' : 'unpaid';

    const coupon = rand() < 0.18 ? pick(couponDocs) : null;
    const reason = status === 'cancelled' ? pick(['Plans changed', 'Dates changed at work', 'Booked a different place', 'Family emergency']) : status === 'rejected' ? 'Not available on these dates' : undefined;
    const paymentId = pay === 'unpaid' ? undefined : `pay_TEST${String(refNumber).padStart(6, '0')}`;
    const id = addBooking({ from, to, guests, status, pay, reason, paymentId }, pkg, traveller, priceFor(pkg, from, to, guests, coupon));

    if (status === 'completed' && rand() < 0.9) {
      const q = rand();
      const rating = q < 0.5 ? 5 : q < 0.83 ? 4 : q < 0.93 ? 3 : 2;
      const pool = rating <= 3 ? data.lowComments : pkg.type === 'stay' ? data.stayComments : data.tripComments;
      reviewOf(pkg, traveller, id, to, rating, `${pick(data.openers)} ${pick(pool)}`.trim());
    }
    generated += 1;
  }

  await Booking.insertMany(bookingDocs);
  await Review.insertMany(reviewDocs);
  await Promise.all(createdPackages.map((p) => recalculate(p._id)));
  const countBy = bookingDocs.reduce((acc, b) => ({ ...acc, [b.status]: (acc[b.status] || 0) + 1 }), {});
  console.log(`Created ${bookingDocs.length} bookings`, countBy);
  console.log(`Created ${reviewDocs.length} reviews`);

  const priya = users['traveller@stayflow.com'];
  const saved = [
    { user: priya._id, itemType: 'package', itemModel: 'Package', item: byTitle['Ocean View Villa']._id },
    { user: priya._id, itemType: 'package', itemModel: 'Package', item: byTitle['Pine Forest Cabin']._id },
    { user: priya._id, itemType: 'destination', itemModel: 'Destination', item: created['Udaipur']._id },
  ];
  const seen = new Set(saved.map((s) => `${s.user}${s.item}`));
  for (const traveller of travellers) {
    const count = 2 + Math.floor(rand() * 4);
    for (let i = 0; i < count; i += 1) {
      const isPackage = rand() < 0.7;
      const target = isPackage ? pick(bookable) : created[pick(allDestinations).name];
      const key = `${traveller._id}${target._id}`;
      if (seen.has(key)) continue;
      seen.add(key);
      saved.push({ user: traveller._id, itemType: isPackage ? 'package' : 'destination', itemModel: isPackage ? 'Package' : 'Destination', item: target._id });
    }
  }
  await Wishlist.insertMany(saved);
  console.log(`Created ${saved.length} saved items`);

  await mongoose.disconnect();
};

seed().catch(async (err) => {
  console.error(err.message);
  await mongoose.disconnect();
  process.exit(1);
});
