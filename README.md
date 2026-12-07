# Gather

Gather is an event discovery and booking app. Explore 24 sample events across 13 categories, filter by city, and see the venue, ticket price, and booking fee before you reserve a spot.

## Who can use Gather?

- **Visitors** can browse the catalog without signing in.
- **Members** can create an account, book events, check their booking status, and cancel a reservation.
- **Administrators** can manage events and categories, approve or reject bookings, and read support messages.

## Database, languages, and tools

| Technology | How Gather uses it |
| --- | --- |
| MongoDB | Stores users, events, categories, bookings, sign-in sessions, and contact messages in six collections. |
| Mongoose | Defines the structure of those records and reads and writes them in MongoDB. |
| HTML, CSS, JavaScript | Build the browser interface, style the pages, and handle actions such as searching and booking. |
| Node.js and Express | Run the JavaScript backend, serve the frontend, and handle API requests. |
| JSON | Carries event, account, and booking data between the browser and the API. |
| bcryptjs and Node.js crypto | Hash passwords, generate random session tokens, and hash tokens for storage. |
| dotenv and cors | Load local settings from a private `.env` file and control which browser origins can access the API. |
| mongodb-memory-server | Starts a temporary MongoDB database for the local demo. |
| npm and PowerShell | Install dependencies and run the project on Windows. |
| Git, GitHub, and Markdown | Track code changes, host the source repository, and format this README. |

## How the API works

Gather uses its own REST API. The browser requests events with `GET /api/events`, signs members in with `POST /api/login`, and creates reservations with `POST /api/bookings`. Members can view their reservations with `GET /api/bookings`. Administrators review them with `PATCH /api/bookings/:id/status`.

The backend uses **Node.js**, **Express**, and **Mongoose**. Express provides the REST API, and Mongoose connects it to MongoDB. For example, the browser uses `GET /api/events` to load the catalog, `POST /api/login` to sign in, and `POST /api/bookings` to reserve a spot.

## Open the app

[Open Gather on your computer](http://localhost:5002) once the app is running on port 5002.

## Try Gather on your computer

1. Install Node.js 20.19 or newer.
2. Download and extract this repository, or clone it with Git.
3. Open PowerShell in the folder containing `package.json` and run:

   ```powershell
   npm ci
   $env:PORT = '5002'
   npm run demo
   ```

4. When the terminal says **Gather is ready**, open the app in your browser. Keep PowerShell open while using it. [Open Gather locally](http://localhost:5002)

The first launch may take a few minutes while MongoDB downloads. Stopping the demo clears its accounts and bookings. To keep data between sessions, set `MONGO_URI` to a persistent MongoDB connection in your local `.env` file and run `npm start`.


## What makes Gather different?

Gather connects event discovery with booking review. Visitors can explore events by city or category and see the ticket price and booking fee before signing up. Once a member requests a spot, an administrator can approve or reject the booking, and the member can check its status. Gather also checks capacity and prevents the same member from booking an event twice.

You can try both sides of that process locally. The demo includes 24 sample events across 13 categories and starts its own temporary MongoDB database. Book a spot as a member, then sign in with a configured admin account to review it.
