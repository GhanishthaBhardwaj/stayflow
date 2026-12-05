# StayFlow Progress

## Design source of truth
The prototype files are `design/StayFlow_UI_Prototype_v5.html` and `design/StayFlow_UI_Prototype_v5.pdf`. Every reference in CLAUDE.md now uses the `_v5` filenames.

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
- `preferences.budget` is a Number. CLAUDE.md does not give its type and the prototype does not show it, so please confirm.
- The test setup passes `runtimeAdapters: { os }` when it connects to the in-memory database. Jest cannot do the driver's dynamic `import('os')`, which leaves the handshake metadata empty and mongod rejects the connection. This only affects tests. The app code is unchanged.
- The first test run downloads the MongoDB binary (about 600 MB), which takes several minutes.

### Pending
- You need to create `server/.env`. It needs `MONGO_URI`, `JWT_SECRET` and the three `SEED_*_PASSWORD` values before `npm run dev` and `npm run seed` work. `EMAIL_*` can wait.
- Nothing has been committed yet.
- `npm run dev`, `npm run seed` and a Postman 403 check have not been run, because they need your `.env` and database.
