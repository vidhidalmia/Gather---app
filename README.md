# Gather

Gather is an event discovery and booking app built with Node.js, Express and MongoDB. Members can search events by city or category, view ticket prices and booking fees in Indian rupees, reserve a place and track their bookings. Administrators manage the catalog, review bookings and read support messages.

## Run the demo

Install Node.js 20.19 or newer, then run these commands from the folder containing `package.json`:

```sh
npm ci
npm run demo
```

The first run downloads a MongoDB binary and can take several minutes. When the terminal prints **Gather is ready**, open the URL it displays and keep the terminal running. The default address is <http://localhost:5000>. Opening the app through Express lets the browser use the same server for sign-in and bookings.

The demo loads **24 fictional events across 13 categories**. Its temporary database is cleared when the server stops, including accounts, bookings and edits made during that session.

If port 5000 is already in use, choose another port before starting the demo. In PowerShell, run:

```powershell
$env:PORT = '5002'
npm run demo
```

## Administrator access

Before starting the server, create a file named `.env` beside `server.js`. Set `ADMIN_EMAIL` to the email you want to sign in with and `ADMIN_PASSWORD` to a unique password of at least 12 characters. Keep this file private.

At startup, Gather creates the administrator if that email is available. Choose **Sign in** in the app and enter those credentials. **Create account** registers a regular member. Changing the password in `.env` does not reset an existing administrator's password in a persistent database.

## Keep data between restarts

Start a local MongoDB service or use a hosted MongoDB database. For local development, add the following settings to your `.env` file. Replace the connection string if you use a hosted database.

```dotenv
MONGO_URI=mongodb://127.0.0.1:27017/gather
USE_MEMORY_DB=false
SEED_DEMO_DATA=true
```

Run `npm run dev` for automatic reloads during development, or `npm start` for a normal launch. Sample events are inserted by seed key, so restarting preserves existing records. Set `SEED_DEMO_DATA=false` to skip sample event insertion.

On Windows 11 on Arm, the temporary database uses x64 emulation. If the binary cannot run, set `DEMO_USE_MONGO_URI=true` and point `MONGO_URI` at a separate demo database before running `npm run demo`. In this mode, accounts and bookings persist in that database.

## Project layout

| Path | Purpose |
| --- | --- |
| `public/index.html`, `public/app.js` | Browser interface, forms and API client |
| `server.js` | Express routes, database connection, startup and access controls |
| `models/` | Mongoose models for users, sessions, events, categories, bookings and messages |
| `seed/demoCatalog.js` | Sample event titles, schedules, venues, prices and fees |
| `scripts/start-demo.js` | Demo startup and database selection |

The catalog takes inspiration from BookMyShow’s event categories. All sample listings and prices are illustrative. [BookMyShow events](https://in.bookmyshow.com/explore/events)

## API overview

| Action | Endpoint |
| --- | --- |
| Check database connectivity | `GET /api/health` |
| Register, sign in or sign out | `POST /api/register`, `POST /api/login`, `POST /api/logout` |
| View or update your profile | `GET /api/me`, `PUT /api/profile` |
| Browse events and categories | `GET /api/events`, `GET /api/categories` |
| View, create or cancel bookings | `GET /api/bookings`, `POST /api/bookings`, `DELETE /api/bookings/:id` |
| Contact the team | `POST /api/contact` |
| View the admin dashboard or review a booking | `GET /api/admin/data`, `PATCH /api/bookings/:id/status` |

Authenticated requests use a session cookie. Clients must include the `X-Requested-With: GatherApp` header on write requests. Passwords are hashed with bcrypt. Session cookies are HTTP-only and use SameSite=Lax. The server stores hashed session tokens in MongoDB and expires them after seven days. Booking creation reserves capacity atomically, and a unique index prevents duplicate reservations for the same member and event.

## Deployment

Use a persistent MongoDB database with backups, enable HTTPS and set `NODE_ENV=production` for secure session cookies. Configure `CORS_ORIGINS` if the frontend runs on a separate origin. Login throttling uses process-local counters, so a deployment with multiple server instances needs a shared rate limiter.

Filter files
