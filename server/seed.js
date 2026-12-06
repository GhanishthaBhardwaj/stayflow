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
const { recalculate } = require('./src/services/reviewService');

const accounts = [
  { name: 'StayFlow Admin', email: 'admin@stayflow.com', role: 'admin', passwordKey: 'SEED_ADMIN_PASSWORD' },
  { name: 'Coastal Stays', email: 'provider@stayflow.com', role: 'provider', passwordKey: 'SEED_PROVIDER_PASSWORD' },
  { name: 'Himalayan Trails', email: 'provider2@stayflow.com', role: 'provider', passwordKey: 'SEED_PROVIDER_PASSWORD' },
  { name: 'Priya Sharma', email: 'traveller@stayflow.com', role: 'traveller', passwordKey: 'SEED_TRAVELLER_PASSWORD' },
  { name: 'Rahul Mehta', email: 'traveller2@stayflow.com', role: 'traveller', passwordKey: 'SEED_TRAVELLER_PASSWORD' },
  { name: 'Neha Iyer', email: 'traveller3@stayflow.com', role: 'traveller', passwordKey: 'SEED_TRAVELLER_PASSWORD' },
];

const photoTerms = { stay: 'hotel', tour: 'travel', activity: 'adventure' };
const searches = new Map();

const searchPhotos = async (query) => {
  if (!process.env.UNSPLASH_ACCESS_KEY) return [];
  if (!searches.has(query)) {
    const url = `https://api.unsplash.com/search/photos?per_page=12&orientation=landscape&query=${encodeURIComponent(query)}`;
    const response = await fetch(url, { headers: { Authorization: `Client-ID ${process.env.UNSPLASH_ACCESS_KEY}` } }).catch(() => null);
    const body = response && response.ok ? await response.json() : { results: [] };
    searches.set(query, body.results.map((photo) => photo.urls.regular));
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


const bookings = [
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
  await User.deleteMany({ email: { $in: accounts.map((a) => a.email) } });

  const users = {};
  for (const { passwordKey, ...account } of accounts) {
    users[account.email] = await User.create({ ...account, password: process.env[passwordKey] });
    console.log(`Created ${account.role}: ${account.email}`);
  }

  const created = {};
  let photosFound = 0;
  for (const item of destinations) {
    const slug = item.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const photos = (await searchPhotos(`${item.name} ${item.state} India`)).slice(0, 3);
    if (photos.length) photosFound += 1;
    created[item.name] = await Destination.create({ ...item, imageUrls: photos.length ? photos : item.imageUrls, slug, createdBy: users['admin@stayflow.com']._id });
  }

  const groupCount = {};

  for (const { owner, destination, ...item } of packages) {
    const group = `${destination} ${item.type}`;
    const position = groupCount[group] || 0;
    groupCount[group] = position + 1;
    const pool = await searchPhotos(`${destination} ${photoTerms[item.type]}`);
    const photos = pool.slice(position * 3, position * 3 + 3);
    if (photos.length) photosFound += 1;
    await Package.create({
      ...item,
      imageUrls: photos.length ? photos : item.imageUrls,
      priceUnit: item.type === 'stay' ? 'per night' : 'per person',
      provider: users[owner]._id,
      destination: created[destination]._id,
    });
  }
  console.log(`Created ${destinations.length} destinations and ${packages.length} packages`);
  console.log(process.env.UNSPLASH_ACCESS_KEY ? `Unsplash photos used for ${photosFound} items` : 'UNSPLASH_ACCESS_KEY not set, kept the local photos');

  for (const { destination, startOffset, endOffset, items, ...fields } of trips) {
    const trip = await Trip.create({
      ...fields,
      startDate: daysFromNow(startOffset),
      endDate: daysFromNow(endOffset),
      user: users['traveller@stayflow.com']._id,
      destination: created[destination]._id,
    });
    const counts = {};
    for (const [dayNumber, time, title, location, notes] of items) {
      counts[dayNumber] = (counts[dayNumber] || 0) + 1;
      await ItineraryItem.create({ trip: trip._id, dayNumber, order: counts[dayNumber], time, title, location, notes });
    }
  }
  console.log(`Created ${trips.length} trips`);

  const createdPackages = await Package.find({});
  const byTitle = Object.fromEntries(createdPackages.map((p) => [p.title, p]));
  let refNumber = 142;
  for (const item of bookings) {
    const pkg = byTitle[item.title];
    const traveller = users[item.who];
    const provider = Object.values(users).find((u) => u._id.equals(pkg.provider));
    const startDate = daysFromNow(item.from);
    const endDate = daysFromNow(item.to);
    const nights = Math.round((endDate - startDate) / 86400000);
    const totalAmount = pkg.type === 'stay' ? pkg.price * nights : pkg.price * item.guests;
    const history = [{ status: 'pending', by: traveller._id, at: daysFromNow(item.from - 10) }];
    if (['confirmed', 'completed'].includes(item.status)) history.push({ status: 'confirmed', by: provider._id, at: daysFromNow(item.from - 8) });
    if (item.status === 'completed') history.push({ status: 'completed', by: provider._id, at: daysFromNow(item.to + 1) });
    if (item.status === 'rejected') history.push({ status: 'rejected', by: provider._id, at: daysFromNow(item.from - 9) });
    if (item.status === 'cancelled') history.push({ status: 'cancelled', by: traveller._id, at: daysFromNow(item.from - 20) });
    const madeBooking = await Booking.create({
      bookingRef: `SF-${new Date().getFullYear()}-${String(refNumber).padStart(6, '0')}`,
      startDate,
      endDate,
      guests: item.guests,
      unitPrice: pkg.price,
      totalAmount,
      status: item.status,
      paymentStatus: item.pay,
      razorpayOrderId: item.paymentId ? item.paymentId.replace('pay_', 'order_') : undefined,
      razorpayPaymentId: item.paymentId,
      cancelReason: item.reason,
      statusHistory: history,
      traveller: traveller._id,
      package: pkg._id,
      provider: provider._id,
    });
    if (item.review) {
      await Review.create({ ...item.review, user: traveller._id, package: pkg._id, booking: madeBooking._id });
      await recalculate(pkg._id);
    }
    refNumber += 7;
  }
  console.log(`Created ${bookings.length} bookings`);

  const priya = users['traveller@stayflow.com'];
  const saved = [
    { itemType: 'package', itemModel: 'Package', item: byTitle['Ocean View Villa']._id },
    { itemType: 'package', itemModel: 'Package', item: byTitle['Pine Forest Cabin']._id },
    { itemType: 'destination', itemModel: 'Destination', item: created['Udaipur']._id },
  ];
  await Wishlist.insertMany(saved.map((entry) => ({ ...entry, user: priya._id })));
  console.log(`Created ${saved.length} saved items`);


  await mongoose.disconnect();
};

seed().catch(async (err) => {
  console.error(err.message);
  await mongoose.disconnect();
  process.exit(1);
});
