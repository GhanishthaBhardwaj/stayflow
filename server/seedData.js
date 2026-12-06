const img = (...names) => names.map((n) => `/images/${n}.jpg`);

const extraProviders = [
  ['Konkan Coast Hosts', 'provider3@stayflow.com'],
  ['Malabar Trails', 'provider4@stayflow.com'],
  ['Rajputana Stays', 'provider5@stayflow.com'],
  ['Deccan Heritage Homes', 'provider6@stayflow.com'],
  ['Eastern Ridge Travels', 'provider7@stayflow.com'],
  ['Kumaon Retreats', 'provider8@stayflow.com'],
];

const providerOf = {
  Gokarna: 0, 'Havelock Island': 0, Pondicherry: 0, Goa: 0,
  Varkala: 1, Coorg: 1, Kochi: 1, Munnar: 1, Ooty: 1,
  Jodhpur: 2, Jaisalmer: 2, Agra: 2, Udaipur: 2, Jaipur: 2,
  Hampi: 3, Varanasi: 3, Mumbai: 3,
  Darjeeling: 4, Kolkata: 4,
  Shimla: 5, Mussoorie: 5, 'Spiti Valley': 5, Kasol: 5, 'Bir Billing': 5, Manali: 5, Ladakh: 5, Rishikesh: 5,
};

const travellerNames = [
  'Ananya Rao', 'Rohit Mehra', 'Sana Qureshi', 'Kabir Shah', 'Meera Nair', 'Arjun Reddy', 'Ishita Banerjee', 'Vikram Singh',
  'Pooja Deshmukh', 'Aditya Kulkarni', 'Fatima Sheikh', 'Harpreet Kaur', 'Nikhil Joshi', 'Divya Menon', 'Siddharth Bose',
  'Tanvi Patel', 'Manish Gupta',
];

const destinations = [
  ['Gokarna', 'Karnataka', 'beach', 'October to March', 14.5479, 74.3188, 'Quiet beaches south of Goa. Om beach, Kudle and Half Moon are linked by short cliff trails and a few shacks.', 'goa'],
  ['Havelock Island', 'Andaman and Nicobar', 'beach', 'November to May', 11.9759, 92.9856, 'Clear water, coral reefs and Radhanagar beach. The island is a ferry ride from Port Blair.', 'lifeguard'],
  ['Varkala', 'Kerala', 'beach', 'October to March', 8.7379, 76.7163, 'A red cliff above the Arabian Sea with cafes along the edge, yoga shalas and a temple on the beach.', 'beach-huts'],
  ['Pondicherry', 'Puducherry', 'beach', 'October to March', 11.9416, 79.8083, 'French quarter streets, yellow walls, bakeries and a long promenade along the Bay of Bengal.', 'sunset'],
  ['Munnar', 'Kerala', 'mountain', 'September to May', 10.0889, 77.0595, 'Tea estates on rolling hills at 1,600 metres. Mist in the mornings and short drives to Eravikulam and Top Station.', 'kerala'],
  ['Darjeeling', 'West Bengal', 'mountain', 'March to May and October to December', 27.036, 88.2627, 'Tea gardens, the toy train and a clear view of Kanchenjunga on a good morning.', 'manali'],
  ['Shimla', 'Himachal Pradesh', 'mountain', 'March to June', 31.1048, 77.1734, 'A colonial hill town on a ridge. The Mall, Christ Church and pine walks to Jakhoo temple.', 'cabin'],
  ['Mussoorie', 'Uttarakhand', 'mountain', 'April to June and September to November', 30.4598, 78.0644, 'A hill station above Dehradun with Camel\'s Back Road, Kempty falls and views of the Doon valley.', 'river'],
  ['Coorg', 'Karnataka', 'mountain', 'October to March', 12.3375, 75.8069, 'Coffee estates, waterfalls and Kodava food in the Western Ghats around Madikeri.', 'backwaters'],
  ['Ooty', 'Tamil Nadu', 'mountain', 'March to June', 11.4102, 76.695, 'A Nilgiri hill town with a botanical garden, the nilgiri toy train and tea factories.', 'kerala'],
  ['Jodhpur', 'Rajasthan', 'heritage', 'October to March', 26.2389, 73.0243, 'The blue city below Mehrangarh fort. Clock tower market, step wells and rooftop views of the old town.', 'jaipur'],
  ['Jaisalmer', 'Rajasthan', 'heritage', 'November to February', 26.9157, 70.9083, 'A living sandstone fort in the Thar desert, havelis with carved balconies and camel safaris at Sam dunes.', 'heritage-room'],
  ['Hampi', 'Karnataka', 'heritage', 'October to February', 15.335, 76.46, 'Boulder hills with the ruins of the Vijayanagara empire. Virupaksha temple, Vittala stone chariot and sunsets at Matanga hill.', 'udaipur'],
  ['Varanasi', 'Uttar Pradesh', 'heritage', 'October to March', 25.3176, 82.9739, 'Ghats on the Ganga, evening aarti at Dashashwamedh, narrow lanes and kachori breakfasts.', 'river'],
  ['Agra', 'Uttar Pradesh', 'heritage', 'October to March', 27.1767, 78.0081, 'The Taj Mahal, Agra Fort and Mehtab Bagh across the river. Petha and parathas in Sadar bazaar.', 'jaipur'],
  ['Mumbai', 'Maharashtra', 'city', 'November to February', 19.076, 72.8777, 'Marine Drive, Colaba, local trains and vada pav. Elephanta caves are a ferry ride from the Gateway.', 'sunset'],
  ['Kolkata', 'West Bengal', 'city', 'October to March', 22.5726, 88.3639, 'Tram lines, old bookshops on College Street, Victoria Memorial and street food at every corner.', 'heritage-room'],
  ['Spiti Valley', 'Himachal Pradesh', 'adventure', 'June to October', 32.2461, 78.0349, 'A cold desert with Key and Tabo monasteries, Chandratal lake and villages above 4,000 metres.', 'ladakh'],
  ['Kasol', 'Himachal Pradesh', 'adventure', 'March to June and September to November', 32.0098, 77.3145, 'Parvati valley village on the river with pine forests and the trek to Kheerganga.', 'river'],
  ['Bir Billing', 'Himachal Pradesh', 'adventure', 'March to June and September to November', 32.0412, 76.7194, 'One of the best paragliding sites in Asia, with Tibetan monasteries and tea gardens in the lower village.', 'paragliding'],
];

const photoQuery = { beach: 'beach resort', mountain: 'hill station', heritage: 'heritage haveli', city: 'city street', adventure: 'mountain trek' };
const fallbackPhotos = {
  beach: { stay: img('beach-huts', 'villa'), tour: img('goa', 'sunset'), activity: img('lifeguard', 'goa') },
  mountain: { stay: img('cabin', 'bedroom'), tour: img('manali', 'kerala'), activity: img('paragliding', 'river') },
  heritage: { stay: img('heritage-room', 'living'), tour: img('jaipur', 'udaipur'), activity: img('udaipur-lakes', 'jaipur') },
  city: { stay: img('living', 'bedroom'), tour: img('sunset', 'kerala'), activity: img('backwaters', 'sunset') },
  adventure: { stay: img('cabin', 'river'), tour: img('ladakh', 'manali'), activity: img('paragliding', 'river') },
};

const packages = [
  [0, 'Gokarna', 'stay', 'Kudle Beach Cottages', 2600, 3, 1, 'Mud-wall cottages a minute from Kudle beach. Hammocks on the porch and a shack kitchen that cooks fish thalis.', ['Sea view', 'Breakfast', 'Wi-Fi']],
  [0, 'Gokarna', 'activity', 'Om to Paradise Beach Trek', 1100, 10, 1, 'A guided cliff walk across four beaches with a swim stop at Half Moon and a boat ride back.', ['Guide', 'Lunch', 'Pickup']],
  [6, 'Havelock Island', 'stay', 'Radhanagar Palm Resort', 7800, 4, 1, 'Wooden cottages in a coconut grove ten minutes from Radhanagar beach. Cycle rental included.', ['Breakfast', 'Air conditioning', 'Pool', 'Wi-Fi']],
  [6, 'Havelock Island', 'activity', 'Scuba Dive at Nemo Reef', 4800, 6, 1, 'A first dive with a certified instructor over shallow coral. Equipment, photos and a boat transfer included.', ['Guide', 'Pickup']],
  [1, 'Varkala', 'stay', 'Cliff Edge Rooms', 3400, 2, 1, 'Six rooms on the North Cliff with a sea-facing balcony and a cafe downstairs.', ['Sea view', 'Breakfast', 'Wi-Fi', 'Air conditioning']],
  [1, 'Varkala', 'activity', 'Sunrise Yoga and Cliff Walk', 800, 12, 1, 'A morning yoga class on the cliff followed by a walk to Papanasam beach and a fresh coconut.', ['Guide']],
  [0, 'Pondicherry', 'stay', 'Rue Suffren Guesthouse', 4300, 3, 1, 'A French-colonial house with a courtyard garden, six streets from the promenade.', ['Breakfast', 'Wi-Fi', 'Air conditioning', 'Parking']],
  [0, 'Pondicherry', 'tour', 'Auroville and French Quarter Day', 2200, 10, 1, 'Matrimandir viewing, a bakery stop in Auroville and a heritage walk through the White Town.', ['Guide', 'Lunch', 'Pickup']],
  [3, 'Munnar', 'stay', 'Tea Estate Bungalow', 5600, 6, 1, 'A planter\'s bungalow inside a working tea estate. Verandah breakfast with a view of the valley.', ['Breakfast', 'Mountain view', 'Parking', 'Wi-Fi']],
  [3, 'Munnar', 'tour', 'Munnar Tea Trail and Top Station', 1800, 12, 1, 'A tea factory visit, Mattupetty dam and a sunrise drive up to Top Station.', ['Guide', 'Pickup', 'Breakfast']],
  [3, 'Munnar', 'activity', 'Eravikulam Forest Trek', 1300, 8, 1, 'A half-day trek to look for Nilgiri tahr with a forest department guide.', ['Guide']],
  [4, 'Darjeeling', 'stay', 'Tea Garden Homestay', 3900, 4, 1, 'Two rooms above a family tea garden. Home-cooked momos and a chance to pluck leaves in the morning.', ['Breakfast', 'Mountain view', 'Wi-Fi']],
  [4, 'Darjeeling', 'tour', 'Tiger Hill Sunrise and Toy Train', 2600, 10, 1, 'Before-dawn drive to Tiger Hill, a toy train ride to Ghum and the Batasia Loop.', ['Guide', 'Pickup', 'Entry tickets']],
  [2, 'Shimla', 'stay', 'Deodar Lodge', 4600, 4, 1, 'Wood-panelled rooms below the Ridge, with a fireplace in the sitting room.', ['Breakfast', 'Mountain view', 'Parking', 'Wi-Fi']],
  [2, 'Shimla', 'activity', 'Kufri Pony Ride and Snow Walk', 1400, 10, 1, 'A pony ride to the Himalayan nature park and a short walk to the snow line in winter.', ['Guide', 'Pickup']],
  [2, 'Mussoorie', 'stay', 'Landour Cottage', 5200, 4, 1, 'A stone cottage on Landour ridge. Pancakes at the nearby bakery and cedar trees in the garden.', ['Breakfast', 'Mountain view', 'Wi-Fi']],
  [2, 'Mussoorie', 'tour', 'Mussoorie and Kempty Falls Day', 2100, 8, 1, 'Gun Hill by cable car, Camel\'s Back Road and a stop at Kempty falls on the way down.', ['Guide', 'Pickup', 'Lunch']],
  [1, 'Coorg', 'stay', 'Madikeri Coffee Estate Stay', 4800, 6, 1, 'Three rooms inside a coffee plantation with a plantation walk and Kodava breakfast.', ['Breakfast', 'Mountain view', 'Parking', 'Wi-Fi']],
  [1, 'Coorg', 'activity', 'Abbey Falls and Coffee Walk', 1000, 12, 1, 'A morning walk through a coffee estate to Abbey falls with a tasting of fresh filter coffee.', ['Guide', 'Breakfast']],
  [3, 'Ooty', 'stay', 'Nilgiri Garden Villa', 4400, 5, 1, 'A villa near the botanical garden with a lawn and tea served at the window seat.', ['Breakfast', 'Wi-Fi', 'Parking', 'Mountain view']],
  [3, 'Ooty', 'tour', 'Nilgiri Toy Train and Tea Factory', 2300, 10, 1, 'A ride on the Nilgiri mountain railway from Coonoor and a guided visit to a tea factory.', ['Guide', 'Pickup', 'Entry tickets']],
  [2, 'Jodhpur', 'stay', 'Blue City Haveli', 4900, 4, 1, 'A 200-year-old haveli inside the blue lanes with a rooftop that faces Mehrangarh fort.', ['Breakfast', 'Wi-Fi', 'Air conditioning', 'Rooftop terrace']],
  [2, 'Jodhpur', 'tour', 'Mehrangarh and Bishnoi Village Safari', 3100, 8, 1, 'The fort in the morning, then a jeep safari to a Bishnoi village for pottery and opium tea.', ['Guide', 'Pickup', 'Entry tickets']],
  [2, 'Jaisalmer', 'stay', 'Fort View Haveli', 3600, 4, 1, 'Carved sandstone balconies and a terrace restaurant facing the golden fort.', ['Breakfast', 'Wi-Fi', 'Air conditioning', 'Rooftop terrace']],
  [2, 'Jaisalmer', 'activity', 'Sam Dunes Camel Safari and Camp Dinner', 2900, 14, 1, 'A sunset camel ride into the dunes, folk music and a dal baati dinner by the fire.', ['Dinner', 'Pickup', 'Guide']],
  [4, 'Hampi', 'stay', 'Tungabhadra Riverside Rooms', 2300, 3, 1, 'Simple rooms across the river from Hampi bazaar. A coracle takes you over in five minutes.', ['Breakfast', 'Wi-Fi']],
  [4, 'Hampi', 'activity', 'Sunrise Cycle Ride Among the Ruins', 900, 10, 1, 'A cycle tour of Vittala temple, Lotus Mahal and the royal enclosure before the heat sets in.', ['Guide', 'Breakfast']],
  [4, 'Varanasi', 'stay', 'Assi Ghat Guesthouse', 2700, 3, 1, 'A family-run guesthouse with a balcony over Assi ghat and a rooftop for the morning aarti.', ['Breakfast', 'Wi-Fi', 'Air conditioning']],
  [4, 'Varanasi', 'tour', 'Ganga Boat Ride and Sarnath Day', 2400, 8, 1, 'Dawn boat ride along the ghats followed by a guided half-day at Sarnath.', ['Guide', 'Pickup', 'Breakfast']],
  [2, 'Agra', 'stay', 'Taj View Rooms', 4100, 3, 1, 'Rooftop rooms with a view of the Taj, five minutes from the east gate.', ['Breakfast', 'Wi-Fi', 'Air conditioning', 'Parking']],
  [2, 'Agra', 'tour', 'Taj Mahal Sunrise and Agra Fort', 2800, 10, 1, 'Early entry to the Taj, breakfast in Taj Ganj and a guided walk through Agra Fort.', ['Guide', 'Entry tickets', 'Breakfast']],
  [4, 'Mumbai', 'stay', 'Colaba Heritage Apartment', 6800, 4, 1, 'A high-ceilinged apartment on a quiet Colaba lane, a walk from the Gateway of India.', ['Wi-Fi', 'Air conditioning', 'Breakfast']],
  [4, 'Mumbai', 'activity', 'Mumbai Street Food Evening', 1600, 10, 1, 'Four hours of vada pav, pav bhaji and kulfi through Girgaum and Mohammed Ali Road.', ['Guide', 'Dinner']],
  [4, 'Kolkata', 'stay', 'Park Street Residency Suite', 3800, 3, 1, 'A quiet suite behind Park Street with a work desk and a bakery downstairs.', ['Breakfast', 'Wi-Fi', 'Air conditioning', 'Parking']],
  [4, 'Kolkata', 'tour', 'North Kolkata Heritage Walk', 1500, 12, 1, 'Marble Palace, Kumartuli idol workshops and tea at an old adda in Shobhabazar.', ['Guide', 'Entry tickets']],
  [5, 'Spiti Valley', 'stay', 'Kaza Mud House Homestay', 2200, 4, 1, 'A mud-brick homestay in Kibber with butter tea, thukpa and a view of the snow peaks.', ['Breakfast', 'Dinner', 'Mountain view']],
  [5, 'Spiti Valley', 'tour', 'Spiti Circuit Seven Day', 38000, 6, 7, 'Shimla to Kaza and back through Kinnaur with Key, Kibber, Tabo and Chandratal, in a driver-led Innova.', ['Guide', 'Transport', 'Breakfast', 'Dinner']],
  [5, 'Kasol', 'stay', 'Parvati Riverside Cabins', 2500, 4, 1, 'Wooden cabins on the bank of the Parvati with a bonfire every evening.', ['Breakfast', 'Mountain view', 'Bonfire']],
  [5, 'Kasol', 'tour', 'Kheerganga Trek Weekend', 4200, 10, 2, 'A two-day guided trek to the hot spring at Kheerganga with a camp night and meals.', ['Guide', 'Dinner', 'Breakfast', 'Camping gear']],
  [5, 'Bir Billing', 'activity', 'Tandem Paragliding at Billing', 3000, 8, 1, 'A 20 minute tandem flight from Billing to the landing site at Bir with a pilot and a video.', ['Guide', 'Pickup']],
  [5, 'Bir Billing', 'stay', 'Tibetan Colony Guesthouse', 1800, 4, 1, 'Clean rooms in Chogyal with a rooftop that looks at the Dhauladhar range.', ['Breakfast', 'Wi-Fi', 'Mountain view']],
  [2, 'Udaipur', 'stay', 'Lakeside Haveli Suite', 8400, 4, 1, 'A restored haveli on the edge of Lake Pichola. Breakfast on the terrace with the City Palace across the water.', ['Lake view', 'Breakfast', 'Wi-Fi', 'Air conditioning', 'Rooftop terrace']],
  [2, 'Udaipur', 'activity', 'Lake Pichola Sunset Boat Ride', 1100, 12, 1, 'A one-hour boat ride past Jag Mandir with a stop at the island palace.', ['Guide']],
  [2, 'Jaipur', 'stay', 'Bani Park Heritage Home', 3300, 4, 1, 'A family haveli in Bani Park with a garden, home-cooked dinners and a rooftop view of Nahargarh.', ['Breakfast', 'Dinner', 'Wi-Fi', 'Air conditioning', 'Parking']],
  [0, 'Goa', 'activity', 'Dolphin Spotting and Island Cruise', 1400, 20, 1, 'A morning boat from Sinquerim to Grande island with a snorkelling stop.', ['Guide', 'Pickup']],
  [0, 'Goa', 'stay', 'Assagao Garden Stay', 6100, 4, 1, 'A Portuguese-style house in Assagao with a garden pool and a cook for breakfast.', ['Pool', 'Breakfast', 'Wi-Fi', 'Parking', 'Air conditioning']],
  [0, 'Goa', 'stay', 'Vagator Cliff Rooms', 8900, 2, 1, 'Four rooms on the cliff above Vagator beach with an infinity pool facing the sunset.', ['Pool', 'Sea view', 'Breakfast', 'Wi-Fi', 'Air conditioning']],
  [0, 'Goa', 'stay', 'Candolim Beach House', 4800, 6, 1, 'A beach house with three bedrooms, 200 metres from the water, with a kitchen and a parking bay.', ['Sea view', 'Breakfast', 'Parking', 'Wi-Fi', 'Air conditioning']],
  [1, 'Kochi', 'stay', 'Fort Kochi Courtyard Rooms', 3700, 3, 1, 'Rooms around a courtyard in a 150 year old house, two streets from the Chinese fishing nets.', ['Breakfast', 'Wi-Fi', 'Air conditioning']],
  [1, 'Kochi', 'tour', 'Alleppey Backwaters Day Cruise', 2500, 10, 1, 'A day on a kettuvallam through the narrow canals with a Kerala lunch on board.', ['Lunch', 'Guide', 'Pickup']],
  [5, 'Manali', 'stay', 'Old Manali Apple Orchard Stay', 3200, 4, 1, 'Wooden rooms inside an apple orchard in Old Manali with a bonfire in the evening.', ['Breakfast', 'Mountain view', 'Bonfire', 'Wi-Fi']],
  [5, 'Manali', 'tour', 'Atal Tunnel and Sissu Day Trip', 3400, 8, 1, 'A day trip through the Atal tunnel to Sissu waterfall and Lahaul with lunch at Keylong.', ['Guide', 'Pickup', 'Lunch']],
  [5, 'Ladakh', 'tour', 'Leh Nubra Pangong Seven Day', 42000, 8, 7, 'Seven days around Leh, Khardung La, Nubra valley and Pangong lake with acclimatisation days built in.', ['Guide', 'Transport', 'Breakfast', 'Dinner']],
  [5, 'Rishikesh', 'activity', 'Bungee and Flying Fox at Mohan Chatti', 3600, 6, 1, 'A 83 metre jump from a fixed platform, with a safety briefing and a certified crew.', ['Guide', 'Pickup']],
  [5, 'Rishikesh', 'stay', 'Laxman Jhula Ashram Rooms', 1500, 2, 1, 'Plain rooms near Laxman Jhula with a morning yoga session in the garden.', ['Breakfast', 'Wi-Fi']],
  [2, 'Jaisalmer', 'tour', 'Kuldhara and Desert National Park', 3300, 6, 1, 'A jeep day trip to the abandoned village of Kuldhara and the fossil park, with lunch at a dhani.', ['Guide', 'Lunch', 'Pickup']],
];

const stayComments = [
  'Rooms were clean and the host was easy to reach.', 'Exactly as the photos showed. Quiet at night.', 'Good value for the location, we walked everywhere.',
  'Breakfast was simple but fresh. The host recommended a good dinner place.', 'The view from the balcony was the best part of the stay.',
  'Check-in was smooth and the room was ready early.', 'Hot water was slow in the morning but everything else was fine.',
  'Bed was comfortable and the air conditioning worked well.', 'The staff arranged a taxi for us at short notice.', 'Beautiful old building, steep stairs though.',
  'Parking was easy and the street felt safe at night.', 'Wi-Fi was good enough to work for a couple of hours.', 'Felt like staying at a friend\'s home.',
];
const tripComments = [
  'The guide knew the place well and kept the pace comfortable.', 'Pickup was on time and the driver was careful on the ghat roads.',
  'Good plan for the day, we did not feel rushed.', 'Lunch was good, local food and not touristy.', 'Group size was small, which made it easy to ask questions.',
  'Started early and avoided the crowds. Worth it.', 'Learned a lot about the history of the place.', 'Well organised from pickup to drop.',
];
const lowComments = [
  'Room was smaller than expected and the street was noisy.', 'Pickup was late by almost an hour. The rest of the day was fine.',
  'Average stay. Bathroom needed some repair.', 'Nice location but the breakfast was repeated every day.', 'Good guide but the group was too big.',
];
const openers = ['Would book again.', 'Went with family.', 'Travelled as a couple.', 'Came with friends.', 'Solo trip, felt safe.', 'Booked it for our anniversary.', ''];

const tripPlans = [
  { title: 'Jodhpur long weekend', destination: 'Jodhpur', start: 45, end: 47, count: 2, who: 4, items: [[1, '14:00', 'Check in at the haveli', 'Old city', ''], [1, '17:30', 'Sunset at Mehrangarh fort', 'Mehrangarh', ''], [2, '09:00', 'Clock tower market', 'Sardar market', 'Buy spices'], [2, '13:00', 'Lunch at Gypsy', 'Station road', ''], [3, '08:30', 'Bishnoi village safari', 'Guda Bishnoian', '']] },
  { title: 'Munnar tea hills', destination: 'Munnar', start: 60, end: 62, count: 4, who: 5, items: [[1, '15:00', 'Check in at the bungalow', 'Munnar', ''], [2, '06:00', 'Top Station sunrise', 'Top Station', 'Carry a jacket'], [2, '11:00', 'Tea museum', 'Nallathanni', ''], [3, '09:00', 'Eravikulam trek', 'Rajamalai', '']] },
  { title: 'Rishikesh and Kasol', destination: 'Rishikesh', start: 20, end: 24, count: 3, who: 6, items: [[1, '10:00', 'Rafting from Shivpuri', 'Shivpuri', ''], [1, '18:30', 'Ganga aarti', 'Triveni ghat', ''], [2, '09:00', 'Drive to Kasol', 'Kasol', 'Long drive'], [3, '08:00', 'Kheerganga trek', 'Barshaini', '']] },
  { title: 'Varanasi in winter', destination: 'Varanasi', start: 90, end: 92, count: 2, who: 7, items: [[1, '16:00', 'Walk the ghats', 'Assi ghat', ''], [1, '18:45', 'Evening aarti', 'Dashashwamedh ghat', ''], [2, '05:30', 'Dawn boat ride', 'Assi ghat', ''], [2, '10:00', 'Sarnath', 'Sarnath', '']] },
  { title: 'Hampi in three days', destination: 'Hampi', start: 35, end: 37, count: 2, who: 8, items: [[1, '07:00', 'Virupaksha temple', 'Hampi bazaar', ''], [2, '06:00', 'Cycle to Vittala temple', 'Vittala', ''], [2, '17:30', 'Sunset at Matanga hill', 'Matanga', ''], [3, '10:00', 'Lotus Mahal and royal enclosure', 'Kamalapura', '']] },
];

module.exports = { providerOf, extraProviders, travellerNames, destinations, photoQuery, fallbackPhotos, packages, stayComments, tripComments, lowComments, openers, tripPlans };
