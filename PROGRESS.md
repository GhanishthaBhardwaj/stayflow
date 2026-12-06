# StayFlow Progress

## Design source of truth
The prototype files are `design/StayFlow_UI_Prototype_v5.html` and `design/StayFlow_UI_Prototype_v5.pdf`. All references to the prototype use the `_v5` filenames.

## Part 1: Backend foundation + auth (done)

### Built (all in `server/`)
- Express app (`src/app.js`) and starter (`src/server.js`). Config comes from env variables (`src/config/env.js`, `src/config/db.js`).
- Middleware order: helmet (CSP allows Razorpay, image hosts), cors (development only), `express.json` 1mb, cookie-parser, morgan, routes, `notFound`, `errorHandler`.
- `utils`: `ApiError`, `asyncHandler`, `sendEmail` (logs the link in development, Nodemailer in production).
- `middleware`: `protect`, `authorize`, `validate` (Zod), `authLimiter` (10 tries per 15 min per IP, off in tests), `notFound`, `errorHandler` (CastError, duplicate key 409, ValidationError, JWT errors, bad JSON, body too large).
- `models/User.js` as in section 5. The password is hashed with bcryptjs (10 rounds) in a pre-save hook, and `comparePassword` is a method.
- Routes under `/api`:
  - `GET /health`
  - `POST /auth/register`, `/auth/login`, `/auth/logout`
  - `GET /auth/me`
  - `POST /auth/forgot-password`, `/auth/reset-password/:token`
  - `PATCH /users/me`, `/users/me/password`
- `seed.js` creates `admin@stayflow.com`, `provider@stayflow.com` and `traveller@stayflow.com`. Their passwords come from `SEED_*_PASSWORD` in `.env`.
- `.env.example` lists every variable name.

### Tests
`npm test` in `server/`: **2 suites, 37 tests, all passing** (Jest + Supertest + mongodb-memory-server).
- `auth.test.js`: health, 404, register (admin refused, duplicate 409, bad input 400), login (7-day token, deactivated 403), `/me`, logout, forgot and reset (hash only, expiry, single use), profile update, change password.
- `roles.test.js`: no login gives 401, traveller or provider on an admin-only route gives 403, admin gives 200, and a multi-role `authorize` works.
- Part 1 has no real admin endpoint yet, so the admin-only route in `roles.test.js` is mounted on a small test-only app that uses the real `protect` and `authorize`.

### Decisions and notes
- `bcryptjs` is used instead of `bcrypt` (no native build on Windows).
- `preferences.budget` is a Number. The blueprint does not give its type and the prototype does not show it, so please confirm.
- The test setup passes `runtimeAdapters: { os }` when it connects to the in-memory database. Jest cannot do the driver's dynamic `import('os')`, which leaves the handshake metadata empty and mongod rejects the connection. This only affects tests. The app code is unchanged.
- The first test run downloads the MongoDB binary (about 600 MB), which takes several minutes.

### Pending
- You need to create `server/.env`. It needs `MONGO_URI`, `JWT_SECRET` and the three `SEED_*_PASSWORD` values before `npm run dev` and `npm run seed` work. `EMAIL_*` can wait.
- Nothing has been committed yet.
- `npm run dev`, `npm run seed` and a Postman 403 check have not been run, because they need your `.env` and database.

## Part 2: Frontend foundation (done)

### Built (all in `client/`)
- Vite + React + Tailwind (v4, theme tokens in `src/index.css` copied from the prototype CSS). Dev proxy sends `/api` to port 5000.
- `api/client.js`: one axios instance (`VITE_API_URL`, default `/api`, `withCredentials`). A 401 outside `/auth/*` clears the user, and the route guard sends them to `/login`. `api/auth.js` and `api/users.js` hold the calls.
- `context/AuthContext.jsx`: calls `/auth/me` on load, with `login`, `register`, `logout`.
- `components/ui/`: Button, Input, Badge, Modal, Spinner. `components/layout/`: Navbar (sticky, blurs on scroll), Footer, Sidebar, and the Public, Dashboard and Auth layouts. `components/Intro.jsx`: the Discover / Plan / Book / Travel intro, once per session.
- `routes/`: `AppRoutes`, `ProtectedRoute`, `RoleRoute`. A wrong role is sent to its own dashboard.
- Pages: Login, Register (Travel or Host), Forgot password, Reset password, Profile (details, saved travellers, change password), a placeholder dashboard for each role, and 404.
- Motion done: intro screen, page fade between routes, button and chip transitions, sticky blurred navbar, `prefers-reduced-motion`.

### Checks
- `npm run build` passes.
- Playwright run against the real server and a throwaway in-memory database: 16 of 16 checks pass. For all 3 roles: login lands on the right dashboard, refresh keeps the session, a wrong-role page redirects home, logout blocks the dashboard. Also: register as Host lands on /partner, and there is no horizontal overflow on login or register at 390px and 820px. Only console messages: the browser logs the expected 401 from `/auth/me` when logged out.

### Decisions and notes
- The auth side photo is `client/public/images/auth.jpg`, copied from Downloads (`sf_photo-1602216056096-3b40cc0c9944.jpg`, matched to the prototype's auth screen). The confirmation screen's photo is `sf_photo-1605015239078-95f963a8b35c.jpg`, for Part 5.
- Login, Forgot password, Reset password and Profile are not in the prototype. They reuse the auth screen's and dashboard's components. Their headings were approved.
- Sidebar items for screens built in later parts show greyed out and are not clickable yet. Only Overview, Profile and Log out work.
- Dashboards are a greeting only. Stats, trips and tables come in Parts 4 to 6.
- The Navbar is built but only the 404 page shows it. Its links (Destinations, Stays & Experiences, Plan a Trip) go to pages that arrive in Parts 3 and 4.
- Playwright is installed as a dev dependency. The demo-flow test is Part 8.
- The pixelmatch comparison against the prototype was not run. The auth photo is missing, and the prototype's Login, Forgot and Profile screens do not exist.
- No client unit tests were added. The backend suite from Part 1 is unchanged.

### Pending
- `server/.env` still has to be created by you for `npm run dev` and `npm run seed`.

### Changes after review
- Font is now General Sans from Fontshare for the whole site (approved change from the prototype). CSP allows api.fontshare.com and cdn.fontshare.com. Heading letter-spacing is -0.02em.
- The blueprint has the new font line and a rule for short, specific, real text.

## How to start
1. MongoDB runs as a Windows service named MongoDB and starts with Windows. Check it with `Get-Service MongoDB` in PowerShell.
2. Server: `cd server`, then `npm run seed` (first time only), then `npm run dev`. It runs on port 5000.
3. Client: `cd client`, then `npm run dev`. It runs on http://localhost:5173 and sends `/api` to the server.
4. Demo logins (from `server/.env`): `admin@stayflow.com`, `provider@stayflow.com`, `traveller@stayflow.com`.
5. Tests: `npm test` in `server`. They use their own in-memory database.

## Part 3: Destinations + packages (done)

### Built
- Server: Destination and Package models (section 5), Zod validators, controllers, routes for `/destinations` and `/packages`, and `optionalAuth` so public routes show more to owners and admins. `utils/paginate.js` holds paging and regex escaping.
- Destinations: list (search, category, paging, starting stay price), details by slug with published packages, admin create, update and delete. The slug comes from the name. Delete returns 409 while packages use the destination.
- Packages: public list (destination id or slug, type, price range, search that also matches destination name, guests, minimum rating, sort, paging; only published packages from active providers), details with visible reviews, provider own list, create, edit, delete, publish or pause. Ownership check returns 403 "Not your package" for another provider. Delete returns 409 when pending or confirmed bookings end today or later. Admin can edit any package and list every status with `?status=all`.
- Client: Home, Destinations, Destination detail, Packages with filters, Package detail, provider My packages and Add or Edit package, admin Destinations list and form. Shared PackageCard, PackageRow, DestinationCard, Pagination, skeleton, empty and error states, Chip, and hooks useFetch, useTitle, useReveal (fade up on scroll). Sidebar items for these pages are enabled.
- Seed: 4 accounts (admin, provider Coastal Stays, provider2 Himalayan Trails, traveller Priya Sharma), 7 destinations in all 5 categories, 15 packages of all 3 types in published, paused and draft states. Photos are the prototype photos saved in `client/public/images/`.

### Tests
`npm test` in `server`: 4 suites, 81 tests, all passing. Destinations and packages cover success, 401, 403 (role and owner), 400, 404 and 409 where they apply.

### Checks
- `npm run build` passes.
- Playwright at 1440, 820 and 390 px on every new page: no horizontal overflow, no console errors, one H1 and a unique title each.
- Browser flow passes: admin adds a destination, provider adds a draft (hidden from the public), publishes it (traveller finds it and opens it), deletes it with a confirm dialog, admin deletes the destination.
- Pixel comparison with the prototype at 1440 px, photos masked, same font in both. Home: 0.7 to 3.2 percent per 600px band (hero 3.2). Search top band 2.2 percent, detail top bands 3.8 and 4.4 percent. Lower bands differ because the prototype shows sample content the live pages do not have yet (booking box in Part 5, only 3 sample results, amenity filters).

### Done when
Provider A gets 403 editing provider B's package. Proved by the Jest test "gives provider A a 403 when editing provider B package" and by the browser run: provider2 sends a PUT for provider's package and gets "403 Not your package".

### Decisions and notes
- Heart buttons are drawn only where a card gets a save handler. They are wired in Part 6.
- Hero search: the Dates field is for show (availability is checked at booking). Travellers filters packages by capacity.
- Review lists on package pages read the reviews collection directly until the Review model arrives in Part 6. The delete check reads the bookings collection directly until the Booking model arrives in Part 5.

### Needs Ghanishtha
- The packages filter sidebar in the prototype has Amenities. There is no amenity field in the data model, so it is replaced by Destination and Guests filters.
- Prototype's Show all photos button on the detail page is not built (needs a photo viewer, not in the blueprint).
- Seed photos are the prototype photos. Part 7 swaps in Unsplash photos.
- Home mosaic shows the first five destinations by name. Say if you want a fixed featured set.

## Part 4: Trip planner (done)

### Built
- Server: Trip and ItineraryItem models (section 5, end date after start date, index on trip + dayNumber + order), `validators/trip.js`, `controllers/tripController.js`, `routes/tripRoutes.js`. All routes need a traveller login. Another traveller gets 403 "Not your trip".
- `GET /trips/:id` returns one entry per day between the dates, with items sorted by order, and a cost estimate. Shortening a trip below a day that still has items returns 400. Adding an item to a day outside the trip returns 400. Deleting a trip deletes its items.
- Move: `PATCH /trips/:id/items/:itemId/move` with `direction` up or down swaps `order` with the neighbour of the same day and saves both. At the first or last item it returns 400.
- Client: My trips (cards from the prototype, plan a new trip, delete with confirm), trip form (create and edit), trip planner (banner, day tabs, timeline with up and down buttons, edit, remove with confirm, add form, cost card). The Sidebar item "My trips" and the navbar link "Plan a Trip" now work.
- Seed adds two trips for the traveller (Goa Beach Escape with a 4 day itinerary, Manali in Winter).

### Tests
`npm test` in `server`: 5 suites, 108 tests, all passing. Trips cover success, 401, 403 (provider, admin, other traveller), 400, 404, and reorder persistence.

### Checks
- `npm run build` passes.
- Browser run as the traveller: create trip (end before start is refused), 3 day tabs, add items to 3 days, move up and down, refresh keeps the order, edit item, remove with confirm, delete trip with confirm. No console errors. No horizontal overflow at 1440, 820 and 390 px on planner, My trips and the form.
- Pixel comparison of the planner with the prototype at 1440 px, photos masked: 2.1 and 2.4 percent.

### Done when
Reorder survives a page refresh. Proved by the Jest test "swaps an item with its neighbour and the order survives a reload" and by the browser run (order after the moves and after `page.reload()` is identical and different from the start).

### Decisions and notes
- Trip status tag is worked out from the dates: Planning, In progress, Past.
- The trip card shows the number of itinerary items. Bookings are not linked to trips in the blueprint.

### Needs Ghanishtha
- The blueprint gives ItineraryItem no cost or package field, so the cost estimate is worked out from the lowest priced published stay (per night x nights) and activity (per person x travellers) at the trip's destination. Tell me if you want a manual cost field on items instead.
- The prototype's "Bookings in this trip" card is shown as "Stays and experiences" with a link to the destination's packages, because a booking has no trip link in the blueprint.

## Part 5: Booking + Razorpay test payment (done)

### Built
- Server: Booking model (bookingRef, price copied at booking time, statusHistory), `services/bookingService.js` (create, change status, cancel), `services/paymentService.js` (Razorpay order, HMAC-SHA256 signature check), controllers and routes for `/bookings` and `/payments`, Zod validators.
- Rules: start date not in the past, guests within capacity, availability by summing guests of pending and confirmed bookings that overlap (409 "Selected dates are not available"), same traveller cannot hold two active bookings for the same package and dates (409), only published packages, a provider cannot book their own package.
- Status table: pending to confirmed (needs paid), pending to rejected (reason required), pending or confirmed to cancelled (before start date), confirmed to completed (after end date). Anything else returns 400 "Invalid status change". Cancelling or rejecting a paid booking sets paymentStatus to refunded (simulated).
- Payment: `POST /payments/order` creates an order for totalAmount, `POST /payments/verify` checks the signature and marks the booking paid. A closed or failed checkout sets failed and the traveller can retry. Missing keys return 503 "Payments are not set up yet". Razorpay being unreachable returns 502.
- Client: booking widget on the package page, checkout (details), payment page with Razorpay Checkout, confirmation page, My bookings (filters, pay now, cancel with confirm), booking detail with status history, provider Booking requests (confirm, reject with reason, mark completed).
- Seed adds two more travellers and 11 bookings covering every status.

### Tests
`npm test` in `server`: 7 suites, 149 tests, all passing. Bookings and payments cover success, 401, 403 (role and owner), 400, 404, 409, every status move, and signature checks with a wrong signature.

### Checks
- `npm run build` passes.
- All new pages at 1440, 820 and 390 px: one H1, unique titles, no horizontal overflow, no console errors.
- Pixel comparison with the prototype at 1440 px, photos masked: checkout 2.1 percent in the top section and 14.4 percent in the lower part, confirm 1.7 and 8.2 percent. The lower difference is the missing cleaning and service fee rows and the guest form that the data model does not have (see below).
- Browser run with a fake Razorpay (local order server and a stubbed checkout script): traveller books, pays, lands on the confirmation page, booking shows as paid, cancels with the confirm dialog, provider confirms a paid booking, reject stays disabled until a reason is typed. No console errors.

### Done when
A test payment marks the booking paid and overbooking returns 409. Proved by the Jest tests "marks the booking paid with a valid signature" and "returns 409 when the dates are full", and by the browser run above.

### Needs Ghanishtha
- Razorpay test keys are missing. Add RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET to `server/.env` and VITE_RAZORPAY_KEY_ID to `client/.env`. Until then paying shows "Payments are not set up yet". Tests use mocked keys.
- Special requests and extra guest details are not stored, the Booking model in the blueprint has no field for them. Name and phone are shown from the profile.
- The prototype's cleaning fee and service fee rows are not built, the blueprint copies only unitPrice and totalAmount.
- "Add to my trip plan" and the "Available for your dates" indicator are not built, there is no endpoint for them in the blueprint.
- Rejecting a paid booking also marks it refunded.

## Part 6: Reviews, wishlist, dashboards, admin (done)

### Built
- Server: Review and Wishlist models (unique review per booking, unique wishlist per user + type + item), `services/reviewService.js` (add, delete, hide, and recalculation of avgRating and reviewCount after every change), controllers and routes for `/reviews`, `/wishlist` and `/admin`.
- Review rules: traveller owns a completed booking, one review per booking (409), rating 1 to 5, owner or admin can delete, admin can hide or show. Hidden reviews are not public and are not counted in the package rating.
- Wishlist: packages and destinations, duplicate gives a friendly 409, only the owner can remove.
- Admin: stats (users by role, packages by status, bookings by status, destinations, reviews), users list with search, activate and deactivate (cannot deactivate yourself), all bookings with search and status filter, all reviews, hide review.
- A deactivated user cannot log in (403 "Your account has been deactivated"), an existing session stops working (401) and their packages disappear from public lists.
- Bookings list for travellers now says whether a booking is already reviewed. The provider list returns a summary (total, pending and paid, earnings).
- Client: traveller dashboard, partner dashboard and admin dashboard with count-up numbers, wishlist page, write review page, admin Users, Packages, Bookings and Reviews pages, working heart buttons on every card (guests are sent to login). Shared pieces: StatCard, UsersTable, BookingActions, ProviderBookingTable. All sidebar items are enabled.
- Seed adds 3 reviews (package ratings are recalculated) and 3 saved items for the traveller.

### Tests
`npm test` in `server`: 10 suites, 196 tests, all passing. New suites: reviews, wishlist, admin. Each covers success, 401, 403 (role and owner), 400, 404 and 409 where they apply. The old package test that inserted raw review documents now creates real Review documents.

### Checks
- `npm run build` passes.
- All new pages at 1440, 820 and 390 px: one H1, unique titles, no horizontal overflow, no console errors.
- Pixel comparison with the prototype at 1440 px, photos masked: traveller dashboard 3.5 and 3.3 percent, partner 3.1 and 7.4 percent, admin 4.2 and 3.1 percent. The remaining difference is the seed data (names, numbers, dates and extra rows) against the prototype's sample data, the layout, sizes and spacing follow the prototype.
- Browser run: provider marks a finished booking completed, traveller writes a review (rating required, review shows on the package page, rating goes from 0 to 2.0 with 1 review, the review button disappears), heart on a package adds it to the wishlist and removing it empties the page, admin hides the review (rating goes back to 0), admin deactivates a user with a confirm dialog and that user cannot log in.

### Done when
A deactivated user cannot log in. Proved by the Jest test "deactivates a user, who then cannot log in, and reactivates them" and by the browser run (the login page shows "Your account has been deactivated").

### Needs Ghanishtha
- The prototype's traveller dashboard shows "Completed trips". Trips have no completed state in the blueprint, so this counts trips whose end date has passed.
- Admin "Reviews" and the admin reviews list (`GET /admin/reviews`) are not in the blueprint endpoint table. They are needed for the Reviews page.
- The login rate limit (10 tries per 15 minutes per IP) is in memory. Restart the server if you hit it while testing.

## Fixes after Parts 3 to 6 (done)

### Keys
RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET, OPENWEATHER_API_KEY and UNSPLASH_ACCESS_KEY are all missing from `server/.env`. `client/.env` was created from the example (VITE_RAZORPAY_KEY_ID is empty). Every feature has a fallback, see "Needs Ghanishtha" below.

### Done
- `GET /admin/reviews`, `GET /packages/:id/availability` and the `specialRequests` and `location` fields are now in CLAUDE.md.
- Package detail: "Show all photos" opens a modal gallery. The booking card shows "Available for your dates" or the reason it is not available, and blocks the request button when it is not. The availability check reuses the same rules as booking creation (`bookingService.checkAvailability`).
- Special requests (max 300 characters) on checkout, saved on the booking and shown on the payment page and booking detail.
- Removed from our pages: the read-only guest details block on checkout (replaced by the special requests box) and the "Guest details" heading on the payment page (now "Your booking"). The cleaning and service fee rows and "Add to my trip plan" were never built, so nothing on screen refers to them.
- Tests: 7 new availability tests and 3 special request tests.

## Part 7: Real APIs (done)

### Built
- `services/weatherService.js` calls OpenWeatherMap from the server only, returns temperature, condition, description, icon and humidity, and caches each destination for 30 minutes in memory. `GET /destinations/:slug/weather` uses it. A missing key or a failed call returns 503 "Weather is not available right now". The destination page then shows "Weather unavailable".
- Destination has `location { lat, lng }`, validated, set from the admin destination form, and seeded with real coordinates for all 7 destinations.
- Leaflet map with OpenStreetMap tiles on the destination and package pages (react-leaflet, no key). The default marker icon is imported through Vite so it shows after the build.
- Helmet CSP lists the OpenStreetMap tile servers, Unsplash, OpenWeatherMap icons, Razorpay and Fontshare.
- Seed fetches Unsplash photos for each destination and package (search by destination and type) when the key is set, and keeps the local photos otherwise or when Unsplash fails.

### Tests
`npm test` in `server`: weather route (success, cache, cache expiry, API refusal, network failure, missing key, 404 cases) and coordinates in responses and validation.

### Checks
Destination and package pages at 1440, 820 and 390 px: one H1, unique titles, no overflow, no console errors. The map shows with its marker and the weather card shows its fallback note.

### Done when
Weather and map show on destination pages: the map shows, and the weather card shows once OPENWEATHER_API_KEY is set (until then the fallback note). Seeded photos load from `/images` until UNSPLASH_ACCESS_KEY is set.

### Needs Ghanishtha
- RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET (server) and VITE_RAZORPAY_KEY_ID (client). The real test-mode payment run has not been done.
- OPENWEATHER_API_KEY for live weather.
- UNSPLASH_ACCESS_KEY, then run `npm run seed` to swap in Unsplash photos. Photographer credit is not stored.

## Part 8: Polish and full test (done)

### Done
- Responsive pass on every page (guest, traveller, partner and admin, 36 routes) at 390, 820 and 1440 px using a script that checks horizontal overflow, console errors and warnings, one H1 per page, and tap targets. On screens up to 900 px all buttons, chips, inputs and links are at least 40 px high: small buttons and chips grow on mobile, back links, breadcrumbs, table links and the "Log in" link get a larger tap area, the dashboard menu button is 44 px, the map zoom buttons are 40 px. Desktop sizes are unchanged.
- The mobile menu opens the sidebar links and closes after choosing one (checked for traveller and admin).
- Accessibility: axe (WCAG 2 A and AA) on every page at three widths. No serious or critical issues are left. The one real find was the Wishlist destination card, which had no height in that grid and its white title sat on the page background, now fixed.
- No console errors or warnings on any page.
- List pages: loading skeleton, empty state, error state, pagination and toasts are present on all of them. Wishlist got an error state and pagination. Destructive actions (delete trip, itinerary item, package, destination, review, cancel booking, reject booking, deactivate user) all open a confirm dialog.
- Motion from CLAUDE.md section 11 rule 8 is present (intro, hero words, hero zoom, fade on scroll, card lift and photo zoom, navbar blur, count-up, page fade, 0.2s transitions) and everything switches off under prefers-reduced-motion.
- Playwright demo test `client/e2e/demo.mjs` (`npm run e2e` in `client`): admin adds a destination, provider publishes a package, a new traveller registers, creates a trip with a 3 day itinerary and reorders it (checked after a refresh), books with special requests and pays (test mode), provider confirms, marks completed, traveller reviews, the package rating becomes 5.0, and the traveller gets 403 on a provider route, a package create and an admin route. It checks for console errors on all three roles. It starts the server (with a fake Razorpay order server and test secret) and the client itself when they are not running. It moves the booking dates into the past in MongoDB for the completed step, because the API does not accept past start dates.
- Postman collection `postman/StayFlow.postman_collection.json`: 51 requests grouped by resource with a `baseUrl` variable and example bodies.
- README written.
- Seed runs cleanly twice in a row: 7 destinations, 15 packages, 2 trips, 11 bookings (every status), 3 reviews, 3 saved items.
- Cleanup: no unused exports, files or imports on the client, no `// CONFIRM` markers left, the only console calls left are the server start line, server errors and the development email link.

### Tests
Jest: 11 suites, 213 tests, all passing. Playwright demo flow: 1 flow, passing.

### Done when
The Playwright demo test passes.

### Notes
- README tools list leaves out the assistant tool named in CLAUDE.md section 2, because the rules say nothing in the repo may mention it.
- The login rate limit is per IP and in memory, so running the demo test and the audit script many times against one running server can hit it. Restart the server to reset it.

## Design v2 and upgrades (done, branch v2)

### Design
- `design/v2/` (DESIGN.md and the `.dc.html` screens) replaces the v5 prototype as the source of truth. CLAUDE.md section 8 tokens and section 11 rules are updated.
- Font is Manrope from Google Fonts. Saffron is gone; colours are navy, ivory, champagne, neutrals and status colours. The helmet CSP now allows Google Fonts.
- Tokens, Button (navy pill), Chip, Badge, Input, a new `Heading` (navy line plus grey second line), Navbar (white bar, and a see-through pill menu inside the Home photo), Sidebar (host is navy, traveller and admin are white) and the cards follow Design v2.
- Home is rebuilt from `Main.dc.html` and `Mobile.dc.html`: one white frame, photo with the menu inside, hero words rising, docked search panel with popular chips, stats row (from the database), destinations (paged with the arrows), featured stays, guest stories (real reviews) and the final banner.
- Packages list follows `Search.dc.html`, package detail follows `Package.dc.html`, checkout and payment follow `Checkout.dc.html`, traveller and host dashboards follow `Traveller.dc.html` and `Host.dc.html`. Other pages only picked up the new tokens and components.
- Tests after this work: 226 Jest tests pass, e2e demo flow passes, axe, overflow and tap audit had only contrast and one table-focus issue, both fixed.
- Screenshots: `docs/design/before/` and `docs/design/after/` (home, package detail, traveller dashboard at 1440px).

### Upgrades
1. Payment mock mode: with no Razorpay keys, or `PAYMENT_MODE=mock`, Payment shows a test page with Pay and "Simulate a failed payment" ("Test mode, no real money"). It sets paid or failed the same way as the Razorpay path.
2. Advanced filters on the packages list (destination, type, price range, guests, amenities, rating, instant booking, free cancellation, sort), active filter chips, Clear all, all kept in the URL. New optional package fields `amenities`, `instantBooking`, `freeCancellation`, `cleaningFee`.
3. Price breakdown (nights x price, cleaning fee, service fee, GST, coupon) in the booking card, checkout and payment. Rates come from `SERVICE_FEE_PERCENT` and `GST_PERCENT`. Coupon model with FIRSTTRIP, MONSOON15 and WEEKEND500, checked on the backend and saved on the booking.
4. Revenue charts (recharts) on the provider and admin dashboards from MongoDB aggregations.
5. Availability calendar on package detail and "Recommended for you" on the traveller dashboard.
6. Seed: 27 destinations, 71 packages, 8 providers, 20 travellers, 331 bookings (all statuses, spread from 6 months back to 3 months ahead), 157 reviews, wishlists, 7 trips and the 3 coupons. The 3 demo logins are unchanged.

### Tests
- New `tests/upgrades.test.js` covers price and coupon logic, quote, booked dates, recommended, filters, mock payment and the stats endpoints.

### Needs Ghanishtha
- `UNSPLASH_ACCESS_KEY` is not set, so the 71 new packages reuse the 20 local photos and many cards repeat the same image. Add the key and run `npm run seed` once; photos are cached in `server/.photo-cache.json`.
- Home "When" field is a placeholder like in the design; packages are not filtered by dates.
- Instant booking and free cancellation are labels and filters only. Booking still needs the host to confirm, and cancelling is allowed before the start date for every package.
- Guest stories on Home come from the newest 4 and 5 star reviews with a comment.

## Backend extras (done)
- Emails go through the Brevo HTTP API (`BREVO_API_KEY`, `EMAIL_FROM`). With no key they are logged to the console. Nodemailer is removed.
- Email verification at signup with a 6 digit OTP (hashed, 10 minutes, 5 tries, resend after 60 seconds). Unverified users can browse but cannot book. Seeded users are verified.
- Booking confirmed email, and the password reset email also uses Brevo.
- Booking creation is atomic with a per-package per-day counter (`Slot`) that has a capacity condition. Cancelling or rejecting releases the days.
- Login locks for 15 minutes after 5 wrong passwords. `express-mongo-sanitize` strips `$` keys from request bodies.
- Tests in `tests/extras.test.js`.
