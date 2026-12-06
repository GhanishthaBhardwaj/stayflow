# StayFlow — Capstone Build Blueprint (MERN)

StayFlow is a MERN travel planning and booking platform covering every requirement of capstone Project 7, kept as simple as the rubric allows, built in 9 parts (one Claude Code session per part).

## 0. Rules for Claude Code (follow in every session)

- Read CLAUDE.md and PROGRESS.md at the start of every session. Do only the part asked for.
- Start each part in plan mode: show the plan (files, components reused, anything unclear) and WAIT for "yes" before coding.
- Write simple, readable code that a student can explain. No code comments. No extra files, libraries or features beyond the current part.
- A part is done only when: backend tests (Jest + Supertest) pass, `npm run build` passes for the client, there are no console errors, and the part's "Done when" check works.
- Never commit secrets. Every key lives in `.env` and is listed by name in `.env.example`.
- Keep everything deployment-ready from Part 1: config from env variables, secure cookies in production.
- Every page follows Design v2 in `design/v2/` (see section 11).
- If something is unclear or missing, STOP and ask. Do not guess or use placeholders silently.
- After every part, update PROGRESS.md: what was built, test results, anything pending.
- Commits: author is only Ghanishtha Bhardwaj. Never add Co-Authored-By, "Generated with", or any Claude/AI/assistant mention in commits, code, README or PROGRESS.md.
- Commit messages: short, lowercase, plain, like a student writes them. Examples: "add user model", "login and register routes", "fix cookie on logout", "booking status rules". No emojis, no "feat:" prefixes, no long descriptions.
- Commit often: small commits after each working piece, not one big commit per part.
- Text must not look AI-generated: no generic marketing lines ("discover your next adventure"), no emojis, no lorem ipsum, no fake names like John Doe. Keep text short, specific and real: Indian places, real-sounding names.
- Work fast: use sensible defaults, only ask me when you truly cannot continue (missing key, missing design info).

## 1. Scope

### Roles (enforced on the backend)

| Role | What they do |
|---|---|
| Traveller | Browses destinations and packages, plans trips with a day-wise itinerary, books, pays (test mode), cancels, reviews, saves to wishlist |
| Provider (Travel Partner / Host) | Adds and manages their own packages (stays, tours, activities), confirms or rejects bookings for them |
| Admin | Manages users, destinations, all packages and bookings, moderates reviews, sees stats |

### Modules covered
Authentication and traveller profile, destination discovery, trip planning and itinerary, packages and services, booking/request flow, payment simulation, booking management, reviews + saved items + admin.

### Not built
Recommendation engine, pricing engine, revenue charts, date locking, in-app notification centre (toasts are enough), audit logs, image upload service (images are pasted as URLs), drag-and-drop (itinerary uses up/down buttons), live payments, chat.

## 2. Architecture

Every request follows one path: React → Axios → Express middleware → router → controller → service → Mongoose → MongoDB. Every error ends in one central `errorHandler`. `asyncHandler` passes errors to `errorHandler`, so no controller needs its own try/catch.

| Layer | Technology | Hosted on |
|---|---|---|
| Frontend | React + Vite, React Router, Tailwind CSS, Axios | Served by the Express server on Render |
| Backend | Node.js + Express, JWT, bcrypt, Zod | Render (one free web service) |
| Database | MongoDB + Mongoose | MongoDB Atlas (free M0) |
| Payments | Razorpay test mode (no real money) | Razorpay test keys |
| External APIs | OpenWeatherMap (weather), Unsplash (seed photos), Leaflet + OpenStreetMap (maps, no key) | Called from the backend; keys in .env |
| Email | Brevo HTTP API: signup code, booking confirmed, password reset | Brevo API key |
| Tools | Git + GitHub, Postman, VS Code, Claude Code, Jest + Supertest, Playwright | n/a |

## 3. Folder structure

```
stayflow/
├── CLAUDE.md
├── PROGRESS.md
├── README.md
├── design/                 # v2/ DESIGN.md + .dc.html screens (source of truth); v5 prototype is retired
├── server/
│   ├── src/
│   │   ├── config/         # env.js, db.js
│   │   ├── models/         # User.js, Destination.js, Package.js, Trip.js, ItineraryItem.js, Booking.js, Review.js, Wishlist.js
│   │   ├── validators/     # Zod schemas: auth.js, package.js, booking.js ...
│   │   ├── middleware/     # auth.js (protect, authorize), validate.js, error.js
│   │   ├── controllers/    # one per resource
│   │   ├── services/       # only: bookingService.js, paymentService.js, weatherService.js, reviewService.js
│   │   ├── routes/         # one per resource + index.js mounting under /api
│   │   ├── utils/          # ApiError.js, asyncHandler.js, sendEmail.js
│   │   └── app.js          # express app; server.js starts it
│   ├── tests/              # Jest + Supertest
│   ├── seed.js
│   └── .env.example
└── client/
    ├── src/
    │   ├── api/            # client.js (axios instance) + one file per resource
    │   ├── context/        # AuthContext.jsx
    │   ├── components/     # ui/ (Button, Input, Badge, Modal, Spinner) + shared (Navbar, Sidebar, PackageCard)
    │   ├── pages/          # public/, auth/, traveller/, partner/, admin/
    │   ├── routes/         # AppRoutes.jsx, ProtectedRoute.jsx, RoleRoute.jsx
    │   └── main.jsx
    ├── e2e/                # Playwright demo-flow test
    └── .env.example
```

Routes decide who can call (middleware), controllers handle request and response, models hold data shape and validation, and a service exists only where logic is big or talks to an outside system. Simple CRUD stays in the controller.

## 4. Authentication, authorization and middleware

### Authentication flow
1. Register: Zod validates input, email unique, password hashed with bcrypt (10 salt rounds), role is traveller or provider (admin only from the seed).
2. Login: find user by email with `+password`, `bcrypt.compare`, block if `isActive` is false, sign a JWT `{ id, role }` that expires in 7 days.
3. Token goes in an httpOnly cookie, `secure` in production, `sameSite: 'lax'` (client and API share one domain).
4. `GET /api/auth/me` restores the session on refresh; AuthContext calls it on app load.
5. Logout clears the cookie.
6. Forgot password: random token with `crypto`, store only its SHA-256 hash and a 15-minute expiry, send the reset link with Nodemailer (in development, log the link to the console). Reset checks hash and expiry, then sets the new password.
7. Change password (logged in): requires the current password.

### Middleware order

| Middleware | Source | What it does | Fails with |
|---|---|---|---|
| `helmet()` | helmet | Secure HTTP headers (CSP allows Razorpay, OpenStreetMap tiles, image hosts) | n/a |
| `cors({ origin: CLIENT_URL, credentials: true })` | cors | Development only (Vite on another port) | browser blocks |
| `express.json({ limit: '1mb' })` | Express | Parses JSON body | 413 |
| `cookieParser()` | cookie-parser | Fills `req.cookies` | n/a |
| `morgan('dev')` | morgan | Logs requests | n/a |
| `authLimiter` | express-rate-limit | 10 login/register tries per 15 min per IP | 429 |
| `protect` | ours | Reads cookie, `jwt.verify`, loads user, sets `req.user` | 401 |
| `authorize(...roles)` | ours | Checks `req.user.role` | 403 |
| `validate(schema)` | ours + Zod | Validates body, params, query | 400 with field errors |
| `notFound` | ours | Unknown route | 404 |
| `errorHandler` | ours | Any error → `{ success: false, message }`; handles invalid ObjectId, duplicate key 11000, ValidationError, JWT errors | right status |

Ownership is checked inside the service/controller: `if (!pkg.provider.equals(req.user._id) && req.user.role !== 'admin') throw new ApiError(403, 'Not your package')`.

Example route:
```js
router.patch('/:id/status', protect, authorize('provider', 'admin'), validate(updateStatusSchema), bookingController.updateStatus);
```

### Three authorization layers
- Role: a traveller can never call `POST /api/packages`.
- Ownership: a provider only edits own packages and acts on bookings for own packages; a traveller only sees own trips and bookings.
- Business rule: a booking can be cancelled only while pending or confirmed and before the start date; only a traveller with a completed booking can review it.

### Response format
```json
{ "success": true, "message": "Booking created", "data": {} }
{ "success": false, "message": "Selected dates are not available", "errors": [] }
```
Status codes: 200, 201, 400, 401, 403, 404, 409 (duplicate), 429, 500.

## 5. Database models

Nine collections, linked by ObjectId, `timestamps: true` on every schema.

| Model | Key fields | References | Indexes / rules |
|---|---|---|---|
| User | name, email, password (select: false), role (traveller/provider/admin), phone, avatarUrl, preferences { budget, interests[] }, savedTravellers [{ name, age, relation }], isActive, resetPasswordToken, resetPasswordExpire | none | email unique; pre-save hook hashes password; method comparePassword |
| Destination | name, slug, country, state, description, category (beach/mountain/heritage/city/adventure), bestTimeToVisit, location { lat, lng }, imageUrls[], isActive | createdBy → User | slug unique; text index on name + description |
| Package | title, type (stay/tour/activity), description, price, priceUnit (per night/per person), inclusions[], capacity, durationDays, imageUrls[], status (draft/published/paused), avgRating, reviewCount | provider → User, destination → Destination | index on destination, provider, price |
| Trip | title, startDate, endDate, travellersCount, notes | user → User, destination → Destination | endDate after startDate |
| ItineraryItem | dayNumber, order, title, time, location, notes | trip → Trip | index on trip + dayNumber + order |
| Booking | bookingRef, startDate, endDate, guests, unitPrice, totalAmount, status, paymentStatus (unpaid/paid/failed/refunded), razorpayOrderId, razorpayPaymentId, cancelReason, specialRequests (optional, max 300 chars), statusHistory [{ status, by, at }] | traveller → User, package → Package, provider → User | bookingRef unique; price copied at booking time |
| Review | rating (1–5), comment, isHidden | user, package, booking | unique on booking |
| Wishlist | itemType (package/destination), item | user, item → Package or Destination (refPath) | unique on user + itemType + item |
| Coupon | code, type (percent/flat), value, maxDiscount, description, isActive | none | code unique; validated on the backend and the discount is saved on the booking |

Package.avgRating and reviewCount are recalculated by the review service after every review is added, hidden or deleted.

## 6. API endpoints (under /api)

List endpoints accept `?page=&limit=&search=&sort=` plus filters.

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| GET | /health | public | Health check for uptime pings |
| POST | /auth/register | public (rate limited) | Create traveller or provider |
| POST | /auth/login | public (rate limited) | Set JWT cookie |
| POST | /auth/logout | logged in | Clear cookie |
| POST | /auth/verify-email | logged in | Verify the 6 digit code emailed at signup (hashed, 10 minutes, 5 tries) |
| POST | /auth/resend-otp | logged in | New code, at most once every 60 seconds |
| GET | /auth/me | logged in | Current user |
| POST | /auth/forgot-password | public | Email reset link |
| POST | /auth/reset-password/:token | public | Set new password |
| PATCH | /users/me | logged in | Update profile, preferences, saved travellers |
| PATCH | /users/me/password | logged in | Change password |
| GET | /destinations | public | List, search, filter by category |
| GET | /destinations/:slug | public | Details + packages there |
| GET | /destinations/:slug/weather | public | Live weather |
| POST/PUT/DELETE | /destinations(/:id) | admin | Manage destinations |
| GET | /packages | public | List, filter by destination, type, price range |
| GET | /packages/mine | provider | Own packages |
| GET | /packages/:id | public | Details + reviews |
| GET | /packages/:id/availability | public | Check `?startDate=&endDate=&guests=` against capacity |
| GET | /packages/:id/quote | public | Price breakdown (nights, cleaning, service fee, GST, coupon) for `?startDate=&endDate=&guests=&coupon=` |
| GET | /packages/:id/booked-dates | public | Fully booked dates for `?month=2027-01` |
| GET | /packages/recommended | traveller | Packages like past bookings, else top rated |
| GET | /stats | public | Counts, average rating and latest reviews for Home |
| GET | /bookings/provider/stats | provider | Revenue this month, occupancy, average booking, cancellation rate, revenue by month, bookings by status |
| GET | /payments/mode | logged in | `mock` or `razorpay` |
| POST | /packages | provider | Create |
| PUT/DELETE | /packages/:id | provider owner, admin | Edit / delete (blocked if future bookings exist) |
| PATCH | /packages/:id/status | provider owner, admin | Publish / pause |
| GET/POST | /trips | traveller | Own trips / create trip |
| GET/PUT/DELETE | /trips/:id | traveller owner | One trip with itinerary |
| POST | /trips/:id/items | traveller owner | Add itinerary item |
| PUT/DELETE | /trips/:id/items/:itemId | traveller owner | Edit / remove item |
| PATCH | /trips/:id/items/:itemId/move | traveller owner | Move item up or down |
| POST | /bookings | traveller | Request booking (availability checked) |
| GET | /bookings/mine | traveller | Own bookings |
| GET | /bookings/provider | provider | Bookings for own packages |
| GET | /bookings/:id | owner traveller, owner provider, admin | Booking detail |
| POST | /payments/order | traveller owner | Create Razorpay test order |
| POST | /payments/verify | traveller owner | Verify payment signature |
| PATCH | /bookings/:id/status | provider owner, admin | Confirm, reject, complete |
| PATCH | /bookings/:id/cancel | traveller owner | Cancel if eligible |
| POST | /reviews | traveller with completed booking | Add review |
| DELETE | /reviews/:id | review owner, admin | Remove review |
| GET/POST/DELETE | /wishlist(/:id) | traveller | Saved packages and destinations |
| GET | /admin/stats | admin | Counts: users, packages, bookings by status |
| GET | /admin/users | admin | List, search users |
| PATCH | /admin/users/:id/status | admin | Activate / deactivate |
| GET | /admin/bookings | admin | All bookings |
| GET | /admin/reviews | admin | All reviews, newest first |
| PATCH | /admin/reviews/:id/hide | admin | Hide a review |

## 7. Business rules and booking states

All rules live on the backend, so they hold when the API is called directly from Postman.

### Booking rules
- Start date cannot be in the past; end date must be after start date (stays) or equal it (one-day activities).
- Guests at least 1 and at most package capacity.
- Availability: sum guests of pending and confirmed bookings overlapping the dates; if adding this booking passes capacity, return 409 "Selected dates are not available".
- Same traveller cannot have two active bookings for the same package and dates (409).
- Only published packages can be booked; a provider cannot book their own package.
- unitPrice and totalAmount are copied into the booking.
- Every status change is pushed to statusHistory.

### Payment (Razorpay test mode)
- Test keys only (`rzp_test_...`).
- Flow: `POST /payments/order` creates an order for totalAmount → frontend opens Razorpay Checkout → traveller pays with a test card or `success@razorpay` UPI → `POST /payments/verify` checks the HMAC-SHA256 signature → `paymentStatus: paid`.
- Failed or closed checkout sets `paymentStatus: failed`; traveller can retry.
- Card details never touch our server; only Razorpay order and payment ids are stored.
- Cancelling a paid booking sets `paymentStatus: refunded` (simulated).

### Other rules
- A package with future pending or confirmed bookings cannot be deleted; pause it instead.
- Reviews only after the booking is completed, one per booking, rating 1–5.
- Wishlist: no duplicates (unique index + friendly 409).
- Deactivated users cannot log in; their packages are hidden from public lists.
- Every destructive action in the UI opens a confirm dialog first.

### Booking states

| From | To | Who | Condition |
|---|---|---|---|
| (new) | pending | traveller | Availability passes |
| pending | confirmed | provider owner or admin | Payment is paid |
| pending | rejected | provider owner or admin | Reason required |
| pending or confirmed | cancelled | traveller owner | Before start date |
| confirmed | completed | provider owner or admin | After end date |

Any other transition returns 400 "Invalid status change". rejected, cancelled and completed are final.

## 8. Frontend

React (Vite) + React Router + Tailwind, one axios instance, an api layer and AuthContext; pages never call axios directly.

Data path: Page → hook (useFetch / form submit) → `api/packages.js` → `api/client.js` (baseURL from `VITE_API_URL`, default `/api`; `withCredentials: true`) → backend. A 401 is caught by the axios interceptor, which clears the user and redirects to /login.

Libraries (only these): react-router-dom, axios, react-hook-form, react-hot-toast, lucide-react, date-fns, recharts, react-leaflet, Razorpay Checkout script.

### Design tokens (Design v2, see design/v2/DESIGN.md)

| Token | Value |
|---|---|
| Navy | `#0F1B2D`: headings, primary buttons, host sidebar, final banner |
| Ivory | `#F4F1EC`: page background; cards and forms `#FFFFFF`; input background `#FAF8F5` |
| Champagne | `#C8A97E` fills for one accent button per page and small accents; champagne ink `#7A6446` for labels and stars |
| Text | body `#3E4450`, muted `#6B6F78`, second heading line `#80868F`, lines `#E7E3DC`, strong lines `#D9D4CB` |
| Status | success `#2F6B4F` on `#E6EEE9`; error `#A33A2E` on `#F5E5E2`; pending `#7A6446` on `#F3EDE3`; neutral `#3E4450` on `#ECEDEF` |
| Font | Manrope (Google Fonts) 400/500/600/700 everywhere. Saffron and General Sans are removed. |
| Headings | hero 80px (42 on phone), section titles 52px (32 on phone), page titles 44px; weight 700, letter-spacing -0.045em; two lines: navy statement, then grey second line |
| Radius | page frame 32, hero image 24, images 22-24, cards 20-24, inputs 12, buttons and chips fully rounded |
| Layout | max width 1240 (hero frame 1408); dashboards use a 248px sidebar (white for traveller and admin, navy for host); only the booking card has a shadow |

### Pages

| Area | Pages |
|---|---|
| Public | Home (search bar, featured destinations and packages), Destinations list, Destination detail, Packages list with filters, Package detail with reviews, 404 |
| Auth | Register (choose Traveller or Provider), Login, Forgot password, Reset password |
| Traveller | Dashboard, My trips, Trip planner (day-wise, up/down reorder), Booking checkout, Payment, Booking confirmation, My bookings, Booking detail, Wishlist, Write review |
| Provider | Dashboard (counts, pending requests), My packages, Create / edit package, Booking requests |
| Admin | Dashboard (stats), Users, Destinations CRUD, All packages, All bookings, Reviews |
| Shared | Profile and settings (details, change password, saved travellers) |

## 9. Build plan

One fresh Claude Code session per part. Never start a part until the previous one passes its checks. Commit after every part.

| Part | Build | Done when |
|---|---|---|
| 1 | Backend foundation + auth: server setup, error handling, User model, all auth routes, protect, authorize, validate, rate limiter, /api/health, admin seed, Jest + Supertest tests for auth | Auth tests pass; wrong role gets 403 in Postman |
| 2 | Frontend foundation: Vite + Tailwind, theme and ui/ components from the prototype, axios instance, AuthContext, route guards, layouts, login/register, profile pages | Register, login, refresh, logout work for all 3 roles |
| 3 | Destinations + packages: destination admin CRUD, package provider CRUD with ownership check, public search with filters and pagination, detail pages | Provider A gets 403 editing provider B's package |
| 4 | Trip planner: Trip + ItineraryItem, planner page with day tabs, add/edit/delete, up/down reorder, cost estimate | Order survives a refresh |
| 5 | Booking + Razorpay test payment: booking model and service with availability check, Razorpay order and signature verification, provider confirm/reject/complete, traveller cancel, status rules, bookingRef | Test payment marks booking paid; overbooking gets 409 |
| 6 | Reviews, wishlist, dashboards, admin: reviews with completed-booking rule, wishlist, traveller and provider dashboards, admin stats, user activate/deactivate, review hide | Deactivated user cannot log in |
| 7 | Real APIs: OpenWeatherMap through the backend, Leaflet map on destination and package pages, seed script with Unsplash photos | Weather and map show; seeded photos load |
| 8 | Polish + full test: responsive pass, loading/empty/error states, confirm dialogs, Playwright full demo-flow test, README, Postman collection | Playwright demo test passes |
| 9 | Deploy: single Render web service (Express serves `client/dist`, SPA fallback to index.html for non-/api routes), MongoDB Atlas, UptimeRobot pinging /api/health every 5 min; guide step by step | Live link opens instantly on a phone |

After each part: "Explain this part like a viva: the request flow, each middleware, and why the code is structured this way."

### Deployment (Part 9)

| Piece | Service | Settings |
|---|---|---|
| Database | MongoDB Atlas M0 | Cluster, database user, network access 0.0.0.0/0, copy connection string |
| App (server + client) | Render web service (free) | Root: repo root; build: `npm install --prefix client && npm run build --prefix client && npm install --prefix server`; start: `npm start --prefix server`; env: MONGO_URI, JWT_SECRET, NODE_ENV=production, RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET, OPENWEATHER_API_KEY, UNSPLASH_ACCESS_KEY, email settings; client build env: VITE_RAZORPAY_KEY_ID |
| Keep-alive | UptimeRobot (free) | HTTP(s) monitor on `https://<app>.onrender.com/api/health`, every 5 minutes |

Only one Render service, so the 750 free hours per month cover running all month.

## 10. Submission checklist

| Rubric line | Marks | Parts | Evaluator must see |
|---|---|---|---|
| Authentication, roles, dashboards | 1.5 | 1, 2, 6 | 3 roles, separate dashboards, 403 when a role calls another role's API |
| Destination and package discovery | 2 | 3 | Search, category and price filters, best time to visit, images, detail pages |
| Trip planner, itinerary, booking | 3 | 4, 5 | Day-wise plan with edit and reorder, bookingRef, Razorpay test payment, status |
| Booking management, DB/API, validation | 2 | 5, 6 | Confirm/reject/cancel rules, 400/409 shown as clear messages, data survives refresh |
| Responsive UI, usability, demo | 1.5 | 0, 8 | Works on phone, loading/empty states, toasts, smooth demo |

Submission: GitHub repo with commits per part; README (overview, features, stack, setup, env names, demo logins for all 3 roles); live link; models and API list; Postman collection; seed data (6+ destinations, 12+ packages, bookings in each status); short demo video.

## 11. Design fidelity rules (always follow)

1. `design/v2/DESIGN.md` and the `.dc.html` screens in `design/v2/project/` are the source of truth (they replace the v5 prototype). The screens need `support.js`, so they are read as text and not run.
2. Match the screens for Home (Main), packages list (Search), package detail (Package), checkout and payment (Checkout), traveller dashboard and planner (Traveller), host dashboard (Host) and phone home (Mobile). Every other page uses the same components, colours and font with no new layout.
3. Tokens live in `client/src/index.css`. Do not invent a new style. Only navy, ivory, champagne, neutrals and status colours are used.
4. Mobile-first: 360-430px first, then tablet, then desktop. No horizontal overflow at 390px and 820px.
5. Real photos with a navy overlay under any text.
6. Motion as in DESIGN.md section 6: hero words rise one by one, slow hero photo zoom, sections fade up on scroll, card lift and photo zoom, 0.2s button transitions, dashboard numbers count up. Nothing animates under prefers-reduced-motion.
7. Fixed UI text comes from the screens. Listings, prices, bookings and users come from the database and seed. Never invent content; mark anything unverified with `// CONFIRM`.
8. If anything is unclear or missing, use the closest Design v2 style and note it in PROGRESS.md.
9. Keep PROGRESS.md updated after every part.
