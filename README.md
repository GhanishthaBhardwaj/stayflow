# StayFlow

StayFlow is a travel planning and booking website built with the MERN stack for my capstone project. A traveller can look through destinations and packages, plan a trip day by day, book and pay (Razorpay test mode), and review the stay afterwards. A partner (host) lists stays, tours and activities and answers booking requests. An admin looks after users, destinations, packages, bookings and reviews.

## Features

**Traveller**
- Register, log in, reset a forgotten password, edit profile and saved travellers
- Search destinations and packages, filter by category, type, price, guests and rating
- Destination page with best time to visit, live weather and a map
- Package page with photos, reviews, an availability check for the chosen dates and a booking card
- Trip planner with day tabs, add, edit and remove activities, move them up or down, cost estimate
- Booking with special requests, test payment through Razorpay, booking reference, cancel before the start date
- Wishlist for packages and destinations, reviews after a completed booking
- Dashboard with upcoming trips, active bookings and recent bookings

**Partner**
- Add, edit, publish, pause and delete own packages (images are pasted as URLs)
- Booking requests: confirm a paid booking, reject with a reason, mark completed after the end date
- Dashboard with package count, booking count, requests waiting and test earnings

**Admin**
- Dashboard with platform counts
- Users: search, activate and deactivate (a deactivated user cannot log in and their packages are hidden)
- Destinations: add, edit, delete
- All packages, all bookings, reviews (hide, show or delete)

## Tech stack

| Layer | What is used |
|---|---|
| Frontend | React with Vite, React Router, Tailwind CSS, Axios, react-hook-form, react-hot-toast, lucide-react, date-fns, react-leaflet |
| Backend | Node.js, Express, JWT in an httpOnly cookie, bcrypt, Zod, helmet, cors, express-rate-limit, morgan |
| Database | MongoDB with Mongoose (MongoDB Atlas for deployment) |
| Payments | Razorpay in test mode |
| External APIs | OpenWeatherMap (weather, called from the server), Unsplash (seed photos), Leaflet with OpenStreetMap (maps, no key) |
| Email | Nodemailer, only for the password reset link |
| Tools | Git and GitHub, Postman, VS Code, Jest and Supertest, Playwright |

## Screenshots

Add the images to a `screenshots` folder and update the paths.

| Page | Image |
|---|---|
| Home | `screenshots/home.png` |
| Destination detail | `screenshots/destination.png` |
| Package detail | `screenshots/package.png` |
| Trip planner | `screenshots/planner.png` |
| Checkout and payment | `screenshots/checkout.png` |
| Traveller dashboard | `screenshots/traveller-dashboard.png` |
| Partner dashboard | `screenshots/partner-dashboard.png` |
| Admin dashboard | `screenshots/admin-dashboard.png` |

## Setup

You need Node.js 20 or newer and a MongoDB database (a local MongoDB or a free MongoDB Atlas cluster).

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

Server (`server/.env`): `NODE_ENV`, `PORT`, `MONGO_URI`, `JWT_SECRET`, `CLIENT_URL`, `EMAIL_HOST`, `EMAIL_PORT`, `EMAIL_USER`, `EMAIL_PASS`, `EMAIL_FROM`, `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_BASE_URL`, `OPENWEATHER_API_KEY`, `UNSPLASH_ACCESS_KEY`, `SEED_ADMIN_PASSWORD`, `SEED_PROVIDER_PASSWORD`, `SEED_TRAVELLER_PASSWORD`

Client (`client/.env`): `VITE_API_URL`, `VITE_RAZORPAY_KEY_ID`

Without the Razorpay keys paying shows a "Payments are not set up yet" message. Without the OpenWeatherMap key the destination page shows "Weather unavailable". Without the Unsplash key the seed keeps the local photos. In development the password reset link is printed in the server console.

## Demo logins

The passwords are the `SEED_*_PASSWORD` values in `server/.env`.

| Role | Email |
|---|---|
| Admin | admin@stayflow.com |
| Partner | provider@stayflow.com, provider2@stayflow.com |
| Traveller | traveller@stayflow.com, traveller2@stayflow.com, traveller3@stayflow.com |

The seed creates 7 destinations, 15 packages, 2 trips, 11 bookings (every status), 3 reviews and a few saved items.

For a test payment use the UPI id `success@razorpay` or a Razorpay test card.

## API

Every route is under `/api`. Responses look like `{ "success": true, "message": "...", "data": {} }`, and errors like `{ "success": false, "message": "...", "errors": [] }`. Import [postman/StayFlow.postman_collection.json](postman/StayFlow.postman_collection.json) into Postman for every endpoint, grouped by resource, with example bodies. Set the `baseUrl` variable if the server is not on port 5000.

| Resource | Endpoints |
|---|---|
| Auth | register, login, logout, me, forgot password, reset password |
| Users | update profile, change password |
| Destinations | list, detail, weather, create, update, delete |
| Packages | list, mine, detail, availability, create, update, status, delete |
| Trips | list, create, detail, update, delete, add, update, remove and move itinerary items |
| Bookings | create, mine, provider, detail, status, cancel |
| Payments | order, verify |
| Reviews | add, delete |
| Wishlist | list, add, remove |
| Admin | stats, users, user status, bookings, reviews, hide review |

Three checks run on the server for every request: the role (a traveller cannot create a package), ownership (a partner only touches own packages and bookings) and the business rule (for example a booking can only be cancelled before the start date).

## Folder structure

```
CLAUDE.md, PROGRESS.md, README.md
design/              UI prototype that every page follows
postman/             Postman collection
server/
  src/config         env and database connection
  src/models         User, Destination, Package, Trip, ItineraryItem, Booking, Review, Wishlist
  src/validators     Zod schemas
  src/middleware     auth (protect, authorize), validate, error handling
  src/controllers    one per resource
  src/services       booking, payment, weather, review
  src/routes         one per resource, mounted under /api
  src/utils          ApiError, asyncHandler, paginate, sendEmail
  tests/             Jest and Supertest
  seed.js            demo data
client/
  src/api            axios instance and one file per resource
  src/context        AuthContext
  src/components     ui (Button, Input, Badge, Modal, Spinner) and shared components
  src/pages          public, auth, traveller, partner, admin, shared
  src/routes         route table and guards
  e2e/               Playwright demo flow
```

## Models

| Model | Main fields |
|---|---|
| User | name, email, password (hashed), role, phone, preferences, saved travellers, isActive |
| Destination | name, slug, state, category, best time to visit, location (lat, lng), images |
| Package | title, type (stay, tour, activity), price, capacity, inclusions, images, status, average rating |
| Trip | title, dates, travellers, notes, user, destination |
| ItineraryItem | day number, order, title, time, location, notes, trip |
| Booking | bookingRef, dates, guests, unit price, total, status, payment status, Razorpay ids, special requests, status history |
| Review | rating, comment, hidden flag, user, package, booking (one review per booking) |
| Wishlist | item type, item, user (no duplicates) |

## Booking states

pending, confirmed, rejected, cancelled, completed. A booking starts as pending. The partner can confirm it once it is paid, or reject it with a reason. The traveller can cancel while it is pending or confirmed and before the start date. The partner marks a confirmed booking completed after the end date. Rejected, cancelled and completed are final.
