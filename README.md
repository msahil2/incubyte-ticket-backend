# Incubyte Take Home Assignment Backend

Express + TypeScript + MongoDB API for the EventHub ticket-booking take-home assignment. It handles user registration/login, event CRUD, ticket booking, seat management, and booking cancellation.

## Tech Stack

| Area | Choice |
| --- | --- |
| Runtime | Node.js (ESM) |
| Language | TypeScript |
| Framework | Express 5 |
| Database | MongoDB + Mongoose |
| Validation | Zod |
| Auth | JWT (HS512) + Argon2 password hashing |
| Security / middleware | Helmet, CORS, request IDs, central error handler |
| Tests | Jest + Supertest + `mongodb-memory-server` |
| Dev tooling | `tsx`, `nodemon` |

## How the App Is Put Together

```text
src/index.ts
  ├─ express.json, requestIdMiddleware, cors, helmet
  ├─ /api/v1 routes (routes/index.ts)
  │    ├─ /health
  │    ├─ /auth      → routes/auth
  │    ├─ /events    → routes/event
  │    └─ /bookings  → routes/booking
  ├─ authMiddleware (Bearer JWT) on protected routes
  ├─ handlers validate input with Zod, enforce business rules, use Mongoose models
  └─ errorMiddleware returns a consistent error envelope
```

Supporting layers:

- `src/domains/*/schema.ts` - Zod request/read/update schemas.
- `src/models/*.model.ts` - Mongoose models and indexes.
- `src/service/config` - Zod-validated environment configuration (singleton).
- `src/service/mongoService.ts` - MongoDB connection singleton.
- `src/middleware` - request ID, JWT auth, and error handling.
- `src/seed` - sample event data, standalone seed runner, and reset runner.
- `src/utils` - `createError`, authenticated-user lookup, validation helpers.

## Features

- Register and log in users; passwords are hashed with Argon2 and never returned.
- Issue access (30 min) and refresh (2 day) JWTs, both signed with HS512.
- List events with pagination and category filtering.
- Search events by name, venue, code, or category.
- Create, update, and delete events.
- Book tickets with an atomic seat reservation and price snapshot.
- Return seats to an event when a booking is cancelled.
- Add seats to an existing event (admin).
- Role-aware event creation and seat management (`admin` required).
- Automatic sample-event seeding on first boot.
- Integration test suites for auth, events, and bookings.

## Prerequisites

- Node.js 20+
- npm
- Docker (recommended for MongoDB) or a running MongoDB instance

## Getting Started

### 1. Start MongoDB

```bash
docker compose up -d
```

This starts MongoDB on `localhost:27017` with the local-development credentials used by the sample connection string below.

### 2. Install dependencies

```bash
npm install
```

### 3. Create a `.env` file

`.env` is git-ignored. Create it in this directory:

```dotenv
APP_ENV=dev
PORT=8080
MONGO_URI=mongodb://takehomeuser:TakeHome%40123@localhost:27017/takehomedb?authSource=admin
ACCESS_TOKEN_SECRET=replace-with-a-long-random-access-secret
REFRESH_TOKEN_SECRET=replace-with-a-long-random-refresh-secret
# Optional: set to false to disable automatic event seeding on startup
# SEED_EVENTS=false
```

`APP_ENV` must be one of `local`, `dev`, or `prod`; all five variables are validated at startup.

### 4. Run the API

```bash
npm run dev
```

The server listens on `http://localhost:8080` by default and exposes routes under `/api/v1`.

Health check:

```bash
curl http://localhost:8080/api/v1/health
# { "message": "Service is healthy" }
```

## Available Scripts

| Script | Description |
| --- | --- |
| `npm run dev` | Start the API with nodemon + tsx, loading `.env` |
| `npm run build` | Compile TypeScript to `dist/` |
| `npm start` | Run the compiled server from `dist/` with `.env` |
| `npm test` | Run the Jest/Supertest integration suites |
| `npm run seed` | Seed sample events if the collection is empty |
| `npm run seed:reset` | Delete all bookings and restore seed seat counts |

## Data Models

### User

| Field | Rules |
| --- | --- |
| `name` | 2-80 characters, trimmed |
| `email` | Valid email, lowercased, unique |
| `password` | Argon2 hash, `select: false` |
| `role` | `user` or `admin` (default `user`) |
| timestamps | `createdAt`, `updatedAt` |

### Event

| Field | Rules |
| --- | --- |
| `code` | Required, unique, uppercase |
| `name`, `venue` | Required, trimmed |
| `category` | `concert`, `conference`, `sports`, or `theatre` |
| `dateTime` | Required, indexed |
| `ticketPrice` | Number, minimum 0 |
| `seatsAvailable` | Whole number, minimum 0 |
| `totalSeats` | Whole number, minimum 0 |
| `createdBy` | ObjectId reference to the creating user |
| timestamps | `createdAt`, `updatedAt` |

### Booking

| Field | Rules |
| --- | --- |
| `user` | ObjectId reference to `user` |
| `event` | ObjectId reference to `event` |
| `tickets` | Whole number, minimum 1 |
| `ticketPriceAtBooking` | Price snapshot at booking time |
| `totalPrice` | `ticketPriceAtBooking * tickets` |
| `bookedAt` | Defaults to now |
| `status` | `confirmed` or `cancelled` |
| `cancelledAt` | Set when cancelled |

Indexes include `user + bookedAt` and `event + status`.

## API Reference

Base URL: `http://localhost:8080/api/v1`

Protected routes require:

```http
Authorization: Bearer <accessToken>
```

### Health

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| GET | `/health` | No | Service health check |

### Auth

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| POST | `/auth/register` | No | Register a user and return tokens |
| POST | `/auth/login` | No | Log in and return tokens |

Register body:

```json
{
  "name": "Sahil Mehdi",
  "email": "sahil@example.com",
  "password": "Password@123"
}
```

Register/login response (`201` / `200`):

```json
{
  "user": {
    "_id": "...",
    "name": "Sahil Mehdi",
    "email": "sahil@example.com",
    "role": "user"
  },
  "token": {
    "accessToken": "...",
    "refreshToken": "..."
  }
}
```

Login errors: `400` validation, `404` unknown email, `401` wrong password. Registration returns `409` for a duplicate email.

### Events

All event routes require a valid access token.

| Method | Path | Role | Description |
| --- | --- | --- | --- |
| GET | `/events?page=&limit=&category=` | Any authenticated user | Paginated event list, sorted by date |
| GET | `/events/search?search=&category=&page=&limit=` | Any authenticated user | Search name, venue, code, or category |
| POST | `/events` | Admin | Create an event |
| PUT | `/events/:id` | Authenticated user | Update allowed event fields |
| DELETE | `/events/:id` | Authenticated user | Delete an event (`204`) |
| POST | `/events/:id/book` | Authenticated user | Book tickets |
| POST | `/events/:id/add-seats` | Admin | Increase available and total seats |

Pagination defaults to `page=1`, `limit=20`; `limit` is capped at `100`. Event lists return:

```json
{
  "message": "Events fetched successfully",
  "data": [],
  "page": 1,
  "limit": 20,
  "total": 0
}
```

Booking body:

```json
{ "tickets": 2 }
```

Booking rules:

- `tickets` must be an integer >= 1.
- The event must exist and must not have started.
- Seats are reserved atomically with a conditional `seatsAvailable >= tickets` update.
- If booking creation fails after seat reservation, the seats are released.
- A successful booking returns the booking document directly with `201`.

Add-seats body:

```json
{ "seats": 10 }
```

`seats` must be an integer >= 1. The response is the updated event document.

> Note: event `PUT` and `DELETE` currently require authentication but do not check for the `admin` role. Only `POST /events` and `POST /events/:id/add-seats` enforce `role === "admin"`.

### Bookings

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| GET | `/bookings/me` | Authenticated user | List the caller's bookings, event populated |
| POST | `/bookings/:id/cancel` | Booking owner | Cancel a confirmed booking |

`GET /bookings/me` response:

```json
{
  "success": true,
  "data": []
}
```

Cancel rules:

- Only the booking owner may cancel.
- The event must not have started.
- A booking can only be cancelled once.
- Cancelling returns the booked seats to `seatsAvailable`.

Cancel response:

```json
{
  "success": true,
  "message": "Booking cancelled successfully",
  "data": {}
}
```

### Error Envelope

Errors passed through the central middleware use:

```json
{
  "success": false,
  "error": {
    "code": "EVENT_NOT_FOUND",
    "message": "Event not found"
  }
}
```

Some handler-level validation failures return `{ "message": "...", "errors": [...] }` instead.

## Testing

```bash
npm test
```

The suites live in `tests/` and use an in-memory MongoDB instance, so they do not touch your development database:

| File | Coverage |
| --- | --- |
| `tests/auth.test.ts` | Registration, login, duplicate/invalid input, hashing, token shape |
| `tests/event.test.ts` | Event list, search, pagination, update, delete, booking, seat validation, model rules |
| `tests/booking.test.ts` | Cancellation ownership, double-cancel, started events, seat restoration, auth |
| `tests/sanity.test.ts` | Jest sanity check |

`tests/testcases-auth.txt` contains the original planned auth test matrix.

## Seed Data

On startup, the API inserts sample events if the `events` collection is empty (disable with `SEED_EVENTS=false`). Seed dates are generated relative to the run so events stay in the future.

- `npm run seed` - same seed logic, without booting the API.
- `npm run seed:reset` - clears bookings and restores seed seat counts.

## My AI Usage

For the backend, AI was used as a design and review aid, not as a replacement for the implementation:

1. **Logical design document (Claude).** I asked Claude to generate a logical design document that narrows the business logic down to a Swagger-like API document with response types. I used that document to shape the routes, handlers, and response contracts.
2. **Mongoose → Zod schemas (ChatGPT).** I used ChatGPT to convert the existing Mongoose schemas into Zod schemas.
3. **Bug fixes, test planning, and test writing (ChatGPT).** I used ChatGPT to fix bugs, suggest test cases, and write test cases **only**. The application/business logic was implemented manually.

The commit history reflects this: test suites and config fixes were AI-assisted, while handler and business-logic implementation commits were written by me.

## Commit History

```text
3300d38  2026-12-13  feat: added seed file and api for adding events
dd7af67  2026-12-13  feat: complete handler and fixed build errors for all routes and endpoints
0aa0bc4  2026-12-13  feat: Added AI written tests for booking
cdb7ea8  2026-12-13  feat: added AI-generated test suite for booking
99df8d6  2026-12-13  feat: added event handlers logic for the test cases
33003e0  2026-12-13  Added AI-authored integration tests for events and business logic
006067f  2026-12-13  feat: added test cases (planned via AI) and implemented manually
d9e1983  2026-12-13  Added zod schema and mongoose models and setup config and boilerplate for jest and supertest based testing
                      1. Used ChatGPT to take mongoose schema and generate the zod schema.
                      2. Used ChatGPT to set up configs and resolve ts-jest based errors.
175357e  2026-12-12  Initial Commit
```

## Project Structure

```text
backend/
├─ src/
│  ├─ index.ts                 # App bootstrap, middleware, route mounting
│  ├─ routes/                  # auth, event, booking, health route + handlers
│  ├─ domains/                 # Zod schemas, JWT service, user repository
│  ├─ models/                  # Mongoose models
│  ├─ middleware/              # auth, error, request ID
│  ├─ service/                 # config and Mongo connection services
│  ├─ seed/                    # seed data, seed runner, reset runner
│  ├─ utils/                   # errors and authenticated-user helpers
│  └─ types/                   # shared constants and types
├─ tests/                      # Jest + Supertest integration tests
├─ docker-compose.yml          # Local MongoDB
├─ jest.config.mjs
├─ tsconfig.json
└─ package.json
```
