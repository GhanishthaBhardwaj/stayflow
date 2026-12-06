# StayFlow

StayFlow is a travel planning and booking website built with the MERN stack for my capstone project. A traveller can look through destinations and packages, plan a trip day by day, book and pay (Razorpay test mode), and review the stay afterwards. A partner (host) lists stays, tours and activities and answers booking requests. An admin looks after users, destinations, packages, bookings and reviews.

## Screenshots

| | |
|---|---|
| Home<br>![Home](docs/screenshots/home.png) | Packages with filters<br>![Packages](docs/screenshots/packages.png) |
| Package detail<br>![Package detail](docs/screenshots/package-detail.png) | Traveller dashboard<br>![Traveller dashboard](docs/screenshots/traveller-dashboard.png) |
| Trip planner<br>![Trip planner](docs/screenshots/trip-planner.png) | Partner dashboard<br>![Partner dashboard](docs/screenshots/provider-dashboard.png) |

## Features

**Traveller**
- Register, verify the email with a 6 digit code, log in, reset a forgotten password, edit profile and saved travellers
- Search destinations and packages, filter by category, type, price, guests, amenities, rating, instant booking, free cancellation and available dates
- Destination page with best time to visit, live weather and a map
- Package page with photos, reviews, an availability calendar and a price breakdown (nights, cleaning fee, service fee, GST, coupon)
- Trip planner with day tabs, add, edit and remove activities, move them up or down, cost estimate
- Booking with special requests, coupon codes, test payment, booking reference, cancel before the start date
- Wishlist for packages and destinations, reviews after a completed booking, recommended packages on the dashboard

**Partner**
- Add, edit, publish, pause and delete own packages (images are pasted as URLs)
- Booking requests: confirm a paid booking, reject with a reason, mark completed after the end date
- Dashboard with revenue this month, occupancy, average booking, cancellation rate, revenue by month and bookings by status

**Admin**
- Dashboard with platform counts, revenue by month and bookings by status
- Users: search, activate and deactivate (a deactivated user cannot log in and their packages are hidden)
- Destinations: add, edit, delete
- All packages, all bookings, reviews (hide, show or delete)

## Tech stack

| Layer | What is used |
|---|---|
| Frontend | React with Vite, React Router, Tailwind CSS, Axios, react-hook-form, react-hot-toast, lucide-react, date-fns, recharts, react-leaflet |
| Backend | Node.js, Express, JWT in an httpOnly cookie, bcrypt, Zod, helmet, cors, express-rate-limit, express-mongo-sanitize, morgan |
| Database | MongoDB with Mongoose (MongoDB Atlas for deployment) |
| Payments | Razorpay test mode, with a built-in test payment page when no keys are set |
| External APIs | OpenWeatherMap (weather, called from the server), Unsplash (seed photos), Leaflet with OpenStreetMap (maps, no key) |
| Email | Brevo HTTP API (signup code, booking confirmed, password reset) |
| Tools | Git and GitHub, Postman, Jest and Supertest, Playwright |

## Folder structure

```
stayflow/
  package.json         build and start commands used on Render
  README.md
  postman/             Postman collection
  docs/screenshots/    images used in this file
  server/
    src/config         env and database connection
    src/models         User, Destination, Package, Trip, ItineraryItem, Booking, Slot, Review, Wishlist, Coupon
    src/validators     Zod schemas
    src/middleware     auth (protect, authorize, requireVerified), validate, rate limiter, sanitize, error handling
    src/controllers    one per resource
    src/services       booking, payment, weather, review
    src/routes         one per resource, mounted under /api
    src/utils          ApiError, asyncHandler, paginate, pricing, analytics, sendEmail
    src/app.js         express app
    src/server.js      checks env, connects to MongoDB, starts listening
    tests/             Jest and Supertest
    seed.js            demo data
  client/
    src/api            axios instance and one file per resource
    src/context        AuthContext
    src/hooks          useFetch, useReveal, useCountUp, useWishlist, useTitle
    src/components     ui (Button, Input, Badge, Modal, Spinner...), layout and shared components
    src/pages          public, auth, traveller, partner, admin, shared
    src/routes         route table and guards
    e2e/               Playwright demo flow
```

## Setup

You need Node.js 24 and a MongoDB database (a local MongoDB or a free MongoDB Atlas cluster).

1. Clone the repository and open the folder.
2. Server:
   ```
   cd server
   npm install
   copy .env.example .env
   ```
   Fill in `.env` (names are listed below), then start it with `npm run dev`. It runs on port 5000.
3. Seed the database (this clears and recreates the demo data, it can be run again at any time):
   ```
   npm run seed
   ```
4. Client, in a second terminal:
   ```
   cd client
   npm install
   copy .env.example .env
   npm run dev
   ```
   Open http://localhost:5173. Vite sends `/api` requests to the server.
5. Tests:
   ```
   cd server && npm test
   cd client && npm run build
   cd client && npm run e2e
   ```
   The Playwright demo test starts the server and the client itself if they are not running, uses a fake Razorpay for the payment step and needs MongoDB from `server/.env`.

## Environment variables

Server (`server/.env`, names are in `server/.env.example`):

| Name | Needed | Purpose |
|---|---|---|
| NODE_ENV | yes | `development` or `production` |
| PORT | no | defaults to 5000, Render sets it |
| MONGO_URI | yes | MongoDB or Atlas connection string |
| JWT_SECRET | yes | long random string that signs the login cookie |
| CLIENT_URL | no | only used for CORS in development |
| BREVO_API_KEY | for email | Brevo API key. Without it emails are printed in the server console |
| EMAIL_FROM | for email | sender address verified in Brevo |
| PAYMENT_MODE | no | `mock` or `razorpay`. Mock is also used when the Razorpay keys are empty |
| RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET | for Razorpay | test keys starting with `rzp_test_` |
| RAZORPAY_BASE_URL | no | only used by the e2e test |
| SERVICE_FEE_PERCENT, GST_PERCENT | no | default 5 and 12 |
| OPENWEATHER_API_KEY | for weather | without it the destination page shows "Weather unavailable" |
| UNSPLASH_ACCESS_KEY | for seed | without it the seed keeps the local photos |
| SEED_ADMIN_PASSWORD, SEED_PROVIDER_PASSWORD, SEED_TRAVELLER_PASSWORD | for seed | passwords of the demo accounts |

Client (`client/.env`): `VITE_API_URL` (default `/api`) and `VITE_RAZORPAY_KEY_ID` (read when the client is built).

On start the server checks the required variables and stops with a clear message if `MONGO_URI` or `JWT_SECRET` is missing. It prints a warning for the optional ones that are not set.

## Demo logins

The passwords are the `SEED_*_PASSWORD` values in `server/.env`. Seeded users are already email verified.

| Role | Email |
|---|---|
| Admin | admin@stayflow.com |
| Partner | provider@stayflow.com, provider2@stayflow.com |
| Traveller | traveller@stayflow.com, traveller2@stayflow.com, traveller3@stayflow.com |

The seed creates 29 users, 27 destinations, 71 packages, 3 coupons (FIRSTTRIP, MONSOON15, WEEKEND500), 7 trips with itineraries, 331 bookings in every status, 157 reviews and saved items.

For a test payment press Pay on the test payment page. With Razorpay keys use the UPI id `success@razorpay` or a Razorpay test card.

## Database models

| Model | Main fields |
|---|---|
| User | name, email, password (hashed), role, phone, preferences, saved travellers, isActive, email verified, OTP hash, login attempts, lock time |
| Destination | name, slug, state, category, best time to visit, location (lat, lng), images |
| Package | title, type (stay, tour, activity), price, capacity, inclusions, amenities, instant booking, free cancellation, images, status, average rating |
| Trip | title, dates, travellers, notes, user, destination |
| ItineraryItem | day number, order, title, time, location, notes, trip |
| Booking | bookingRef, dates, guests, unit price, fees, coupon, total, status, payment status, Razorpay ids, special requests, status history |
| Slot | package, day, guests booked (one document per package per day, used to stop double booking) |
| Review | rating, comment, hidden flag, user, package, booking (one review per booking) |
| Wishlist | item type, item, user (no duplicates) |
| Coupon | code, type (percent or flat), value, maximum discount, active flag |

## API

Every route is under `/api`. Responses look like `{ "success": true, "message": "...", "data": {} }`, and errors like `{ "success": false, "message": "...", "errors": [] }`. Import [postman/StayFlow.postman_collection.json](postman/StayFlow.postman_collection.json) into Postman. Set the `baseUrl` variable if the server is not on port 5000.

| Method | Endpoint | Who | Purpose |
|---|---|---|---|
| GET | /health | public | health check |
| GET | /stats | public | counts and latest reviews for the home page |
| POST | /auth/register | public | create traveller or partner |
| POST | /auth/login | public | set the login cookie |
| POST | /auth/logout | logged in | clear the cookie |
| GET | /auth/me | logged in | current user |
| POST | /auth/verify-email | logged in | check the 6 digit code |
| POST | /auth/resend-otp | logged in | send a new code |
| POST | /auth/forgot-password | public | email a reset link |
| POST | /auth/reset-password/:token | public | set a new password |
| PATCH | /users/me | logged in | update profile and saved travellers |
| PATCH | /users/me/password | logged in | change password |
| GET | /destinations | public | list, search, filter |
| GET | /destinations/:slug | public | detail with packages |
| GET | /destinations/:slug/weather | public | live weather |
| POST, PUT, DELETE | /destinations, /destinations/:id | admin | manage destinations |
| GET | /packages | public | list with filters |
| GET | /packages/mine | partner | own packages |
| GET | /packages/recommended | traveller | based on past bookings |
| GET | /packages/:id | public | detail with reviews |
| GET | /packages/:id/availability | public | check dates and guests |
| GET | /packages/:id/quote | public | price breakdown with coupon |
| GET | /packages/:id/booked-dates | public | fully booked days of a month |
| POST | /packages | partner | create |
| PUT, DELETE | /packages/:id | owner partner, admin | edit or delete |
| PATCH | /packages/:id/status | owner partner, admin | publish or pause |
| GET, POST | /trips | traveller | own trips, create |
| GET, PUT, DELETE | /trips/:id | traveller owner | one trip |
| POST | /trips/:id/items | traveller owner | add itinerary item |
| PUT, DELETE | /trips/:id/items/:itemId | traveller owner | edit or remove item |
| PATCH | /trips/:id/items/:itemId/move | traveller owner | move up or down |
| POST | /bookings | verified traveller | request a booking |
| GET | /bookings/mine | traveller | own bookings |
| GET | /bookings/provider | partner | bookings for own packages |
| GET | /bookings/provider/stats | partner | revenue and occupancy figures |
| GET | /bookings/:id | owner, partner owner, admin | detail |
| PATCH | /bookings/:id/status | owner partner, admin | confirm, reject, complete |
| PATCH | /bookings/:id/cancel | traveller owner | cancel if allowed |
| GET | /payments/mode | logged in | `mock` or `razorpay` |
| POST | /payments/order | traveller owner | create the payment order |
| POST | /payments/verify | traveller owner | verify the payment |
| POST | /reviews | traveller | review a completed booking |
| DELETE | /reviews/:id | owner, admin | remove a review |
| GET, POST, DELETE | /wishlist, /wishlist/:id | traveller | saved items |
| GET | /admin/stats | admin | counts, revenue by month |
| GET | /admin/users | admin | list and search users |
| PATCH | /admin/users/:id/status | admin | activate or deactivate |
| GET | /admin/bookings | admin | all bookings |
| GET | /admin/reviews | admin | all reviews |
| PATCH | /admin/reviews/:id/hide | admin | hide a review |

Three checks run on the server for every request: the role (a traveller cannot create a package), ownership (a partner only touches own packages and bookings) and the business rule (for example a booking can only be cancelled before the start date).

## Security

- Passwords are hashed with bcrypt. The login token is a JWT that lasts 7 days and is kept in an httpOnly cookie, `sameSite: lax`, and `secure` in production, so JavaScript on the page cannot read it.
- Email verification uses a 6 digit code stored only as a hash. It expires in 10 minutes, allows 5 tries and a new code can be asked after 60 seconds. Unverified users can browse but cannot book.
- After 5 wrong passwords an account is locked for 15 minutes. Login and register are also rate limited to 10 tries per 15 minutes per IP.
- helmet sets the security headers and a content security policy that allows only our own files, Google Fonts, Razorpay, OpenStreetMap tiles and image hosts.
- express-mongo-sanitize removes keys starting with `$` from request bodies, which stops NoSQL operator injection.
- Zod validates every body, query and parameter. Errors come back as 400 with the field messages.
- Roles and ownership are checked on the server, so calling the API directly gives the same 403.
- The password reset token is random and only its SHA-256 hash is stored, with a 15 minute expiry.
- Card details never reach our server. Only Razorpay order and payment ids are stored, and the payment signature is checked with HMAC SHA-256.

## How booking works

Booking states: pending, confirmed, rejected, cancelled, completed. A booking starts as pending. The partner can confirm it once it is paid, or reject it with a reason. Packages with instant booking are confirmed by the system right after payment. The traveller can cancel while it is pending or confirmed and before the start date. The partner marks a confirmed booking completed after the end date. Rejected, cancelled and completed are final, and every change is saved in the status history. When a booking is confirmed an email goes to the traveller.

**No double booking.** Each package has one `Slot` document per day with the number of guests booked. A booking reserves its days with one conditional update per day: the guests are added only if the total stays within the package capacity. The `Slot` has a unique index on package and day, so two requests for the last spot cannot both win. The loser gets 409 "Selected dates are not available" and any days it already reserved are released. Cancelling or rejecting a booking releases its days. A test fires two requests at the last spot and expects one 201 and one 409.

**Payment.** The traveller sends a booking, then pays on the payment page. With Razorpay keys the server creates an order, Razorpay Checkout opens, and the server verifies the signature before marking the booking paid. Without keys the app shows its own test payment page with a Pay button and a "Simulate a failed payment" button, and marks the booking paid or failed in the same way. A failed payment can be retried. Cancelling a paid booking refunds it (simulated) only when the package has free cancellation.

## Deployment

The app runs as one Render web service. Express serves the built client from `client/dist` and sends `index.html` for every route that does not start with `/api`, so deep links like `/packages/<id>` work after a refresh. The client calls `/api` on the same domain.

1. Create a free MongoDB Atlas cluster (M0). Add a database user, allow network access from 0.0.0.0/0 and copy the `mongodb+srv://` connection string. Put the database name in it, for example `.../stayflow`.
2. Push the repository to GitHub.
3. On Render create a new Web Service from the repository with these settings:

| Setting | Value |
|---|---|
| Root directory | leave empty (repository root) |
| Runtime | Node |
| Build command | `npm run build` |
| Start command | `npm start` |
| Health check path | `/api/health` |

   `npm run build` installs the client (including its build tools), builds it, and installs the server.
4. Add these environment variables on Render: `NODE_ENV=production`, `MONGO_URI`, `JWT_SECRET`, `BREVO_API_KEY`, `EMAIL_FROM`, `PAYMENT_MODE`, `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `VITE_RAZORPAY_KEY_ID` (same value as `RAZORPAY_KEY_ID`, read at build time), `OPENWEATHER_API_KEY`, `UNSPLASH_ACCESS_KEY`. Keep `PAYMENT_MODE=mock` for a demo without Razorpay keys.
5. Seed the Atlas database once from your laptop: put the Atlas link in `server/.env` as `MONGO_URI` and run `npm run seed` inside `server`.
6. In Brevo, turn off the IP restriction for API keys (Render uses changing IP addresses) and verify the sender address used in `EMAIL_FROM`.
7. Optional: add an UptimeRobot monitor on `https://<app>.onrender.com/api/health` every 5 minutes so the free service does not sleep.

To run the same thing locally: `npm run build`, then `NODE_ENV=production npm start` (on Windows PowerShell set `$env:NODE_ENV="production"` first), and open http://localhost:5000.
