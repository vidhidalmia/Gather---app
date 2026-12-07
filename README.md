# Gather

Gather is an event discovery and booking app served by Express, with MongoDB persistence. The browser app uses a same-origin JSON API; it does not store passwords or booking records in `localStorage`.

## Requirements

- Node.js 20.19 or newer
- MongoDB running locally or a MongoDB connection string (unless using the disposable memory database)

## Quick demo

From the project folder, run `npm install` and then `npm run demo`. Open <http://localhost:5000> in your browser. This starts Gather with a temporary in-memory database and the sample events; **accounts and bookings created in demo mode are cleared when the server stops**. Do not open `public/index.html` directly.

On Windows ARM64, the demo launcher selects the Windows x64 MongoDB binary, which requires Windows x64 app emulation (available on Windows 11 on Arm). If that binary cannot run on your Windows version, set `DEMO_USE_MONGO_URI=true` and put a MongoDB Atlas or other MongoDB connection string in `MONGO_URI` in your local `.env` file, then run `npm run demo` again. Use a separate demo database: the app seeds sample events and writes accounts/bookings to whichever database you configure.

## Run locally

1. Copy `.env.example` to `.env`.
2. Choose a database. For persistent local data, ensure MongoDB is running and set `MONGO_URI`. For a quick disposable demo, set `USE_MEMORY_DB=true`; this starts an ephemeral MongoDB process and **all database contents are discarded when the server stops**. `SEED_DEMO_DATA=true` preloads the sample events.
3. Set `ADMIN_EMAIL` and `ADMIN_PASSWORD` to create the first administrator. Use a unique email and a password of at least 12 characters. Never use a shared default password or commit `.env`.
4. Install and start:

   ```sh
   npm install
   npm run dev
   ```

   Then open <http://localhost:5000>. Use `npm start` for a normal run without file watching. Do not double-click `public/index.html` or open it as a `file://` URL for normal use; the sign-in and create-account screens can preview, but authentication and bookings need the running server.

When `SEED_DEMO_DATA=true`, Gather idempotently adds 24 illustrative sample events across 13 categories, plus those categories, without replacing existing records. Set it to `false` to disable sample event insertion. Sample titles, descriptions, dates, venues, prices and fees are fictional demonstration data, not verified event listings or prices from BookMyShow. Before publishing or accepting payment, replace them with details confirmed by the event organizer. The category breadth and listing metadata take inspiration from BookMyShow's [Events explore page](https://in.bookmyshow.com/explore/events) and [Mumbai events page](https://in.bookmyshow.com/explore/events-mumbai); the saved [reference notes](seed/REFERENCE.md) explain the mapping. New sign-ups are always regular users; the server is the only path that creates the configured initial administrator.

Event listings support date and start time, venue, city, full address, ticket price and a separate per-ticket booking fee in Indian rupees. Existing event records without the newer fields remain readable and show the missing details as unannounced. The catalog can be searched and filtered by category and city.

## Frontend and backend alignment

`public/index.html` provides the Gather-branded single-page interface, while `public/app.js` handles its forms and calls the Express API. The interface keeps the supplied prototype's main sections: sign-in and registration, event discovery and details, bookings, profile, contact, and an administrator area for metrics, events, categories, booking review, and users. The API also persists support messages. Accounts and bookings are stored server-side; do not copy the prototype's hard-coded demo accounts or `localStorage` authentication into this app. Configure the administrator through the environment variables above.

## What is included

- `public/`: Gather frontend and API client
- `models/`: Mongoose schemas for users, events, bookings, categories, sessions, and support messages
- `server.js`: Express API, static hosting, database setup, optional seeds, and access controls
- `seed/demoCatalog.js`: illustrative demo catalog; replace it with verified event data before production use
- `seed/REFERENCE.md`: brief notes and official BookMyShow URLs used as interface/category references

## API overview

- `POST /api/register`, `POST /api/login`, `POST /api/logout`, `GET /api/me`
- `GET /api/events`, admin-only `POST/PATCH/DELETE /api/events`
- `GET /api/categories`, admin-only category create/delete
- `GET/POST /api/bookings`, cancel booking, and admin-only status review
- `POST /api/contact` and the admin inbox/read-status actions under `/api/admin/messages`
- `PUT /api/profile`
- Admin-only `GET /api/admin/data` and `DELETE /api/admin/users/:id`
- `GET /api/health`

The API uses HTTP-only, SameSite session cookies. Session tokens are random, stored as SHA-256 hashes in MongoDB, and expire after seven days. Write requests require a custom request header to reduce cross-site request-forgery exposure. Passwords are bcrypt-hashed. Event capacity is reserved atomically when a booking is created; unique indexes prevent duplicate reservations for the same member and event.

## Deployment notes

Use HTTPS in production so session cookies receive the `Secure` attribute. Keep `.env` private, use a least-privilege MongoDB user, set a strong admin password, restrict `CORS_ORIGINS` if serving the frontend from another origin, and back up the database. This starter keeps authentication/session data in MongoDB but its login throttling counter is process-local; for a multi-instance deployment, move rate limiting to a shared store and add production monitoring/backups. `USE_MEMORY_DB` is for local demos only, not production.
