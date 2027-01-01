# RedDrop Backend

## Overview & Purpose

RedDrop is a blood-donation platform. This Express backend serves the REST API for donor discovery, donation requests, user profiles, funding records, dashboard statistics, and a blood-donation information chatbot.

Authentication is owned by **Better Auth** in the separate Next.js frontend. This service verifies Better Auth-issued JWTs and stores application-specific profile/authorization data in MongoDB.

## Technology Stack

- Node.js (ESM) + TypeScript with `NodeNext` module resolution
- Express 5, `cors`, `helmet`, `express-rate-limit`
- MongoDB official driver (`mongodb`)
- Zod 4 (env and request validation), `jose` (JWKS JWT verification)
- Pino / `pino-http` / `pino-pretty` (structured logging)
- `tsx` (dev runner / scripts), `typescript` (compiler)

## Backend Architecture

- `src/server.ts` — startup: `connectDB()` → `createIndexes(db)` → `app.listen(env.PORT)`; SIGINT/SIGTERM closes HTTP server and MongoDB.
- `src/app.ts` — middleware order: request logger → Helmet → CORS → API rate limiter (100 req / 15 min per IP) → `express.json({ limit: "1mb" })` → `/api/v1` router → `notFound` → `errorHandler` (last two always last).
- Modular feature folders (`src/modules/<feature>/`) with `types`, `validation`, `repository`, `service`, `controller`, `routes`. Controllers stay thin; services hold business rules; repositories own MongoDB access via the centralized `getDB()`.
- Response convention (via `src/shared/utils/api-response.ts`):
  - Success: `{ success: true, message: string, data?: unknown }`
  - Error: `{ success: false, message: string, errors?: unknown[] }`
  - `errorHandler` maps `AppError` subclasses, `ZodError` → 400, MongoDB duplicate key 11000 → 409, and client body-parser errors → safe generic 4xx messages; 5xx details are logged server-side only.

## Folder Structure

```text
src/
  app.ts, server.ts                 Express app and startup/shutdown
  config/                           env, database, indexes, cors, jwt (JWKS)
  middleware/                       auth, authorize, validate, rate-limit,
                                    request-logger, not-found, error-handler
  modules/
    user/                           /api/v1/users
    donation/                       /api/v1/donations
    donor/                          /api/v1/donors/search
    funding/                        /api/v1/funding
    dashboard/                      /api/v1/dashboard
    chatbot/                        /api/v1/chatbot/message
    auth/                           empty scaffold placeholders (no endpoints)
  routes/index.ts                   /api/v1 route registration
  scripts/seed-admin.ts             idempotent admin promotion script
  services/
    payment/                        PaymentProvider abstraction (unconfigured)
    ai/                             AiChatService abstraction + disclaimer
  shared/constants/                 roles, statuses, blood groups, collections
  shared/types/                     application-wide TypeScript types
  shared/utils/                     api-response, app-error, logger,
                                    object-id, pagination
```

## Installation

```bash
npm install
```

Requires Node.js and network access to a MongoDB deployment.

## Environment Setup

Copy `.env.example` to `.env` and fill in real values. `.env` is gitignored; **never commit credentials**. `src/config/env.ts` validates env with Zod at startup and exits on invalid values.

| Variable | Required | Purpose |
| --- | --- | --- |
| `NODE_ENV` | no (`development`) | `development`, `production`, or `test`; enables `pino-pretty` in development |
| `PORT` | no (`3000`) | HTTP port |
| `MONGODB_URI` | yes | MongoDB connection string starting with `mongodb`; database name comes from the URI |
| `CORS_ORIGIN` | yes | Exact frontend origin URL (credentials enabled; no wildcard) |
| `BETTER_AUTH_URL` | yes | Base URL of the Next.js Better Auth server |
| `BETTER_AUTH_JWKS_URL` | yes | JWKS endpoint, typically `<BETTER_AUTH_URL>/api/auth/jwks` |
| `BETTER_AUTH_ISSUER` | no | Expected `iss`; defaults to `BETTER_AUTH_URL` |
| `BETTER_AUTH_AUDIENCE` | no | Expected `aud`; defaults to `BETTER_AUTH_URL` |
| `ADMIN_EMAIL` | no | Alternative to passing the email argument to `npm run seed:admin` |
| `AI_API_KEY` | no | Enables the chatbot when combined with `AI_API_URL` and `AI_MODEL` |
| `AI_API_URL` | no | OpenAI-compatible chat completions endpoint |
| `AI_MODEL` | no | Model name for the AI provider |

Obsolete `JWT_SECRET` / `JWT_EXPIRES_IN` variables are unused (Better Auth owns signing keys via JWKS) and are not in `.env.example`.

## MongoDB Configuration

Collections (names in `src/shared/constants/index.ts`):

- `users` — application profiles (`_id: ObjectId`, `authId`, `name`, `email`, `avatar?`, `bloodGroup?`, `district?`, `upazila?`, `role`, `status`, `createdAt`, `updatedAt`). No passwords or auth secrets.
- `donationRequests` — donation requests with requester/donor contact snapshots, status, and timestamps.
- `fundings` — funding records with unique `transactionId`, amount, status, and verification timestamps.

Indexes created on startup (`src/config/indexes.ts`): unique `users.email`, unique partial `users.authId` (string only), compound `users.{bloodGroup,district,upazila,status}`, `donationRequests.{requesterId,createdAt}`, `donationRequests.{status,donationDate}`, `donationRequests.createdAt`, `fundings.createdAt`, `fundings.status`, and unique partial `fundings.transactionId`.

**Better Auth ↔ application profile relationship:** Better Auth owns its own `user` collection (default name `user`) with string user IDs. The JWT `sub` is that string ID. `users.authId` stores `sub`, while `users._id` is an application ObjectId used by `/api/v1/users/:id/...` routes. Never treat `sub` as an ObjectId. Profile endpoints project out `authId` and all Better Auth internals.

## Better Auth JWT Integration

- Frontend must enable Better Auth's **JWT plugin** so `/api/auth/jwks` and `/api/auth/token` exist; the normal session cookie is not a JWT.
- Send `Authorization: Bearer <token>` with the JWT from `/api/auth/token`.
- `src/config/jwt.ts` uses `jose` `createRemoteJWKSet` + `jwtVerify` to validate signature, expiration, `iss`, and `aud`, with JWKS caching and `kid`-based key rotation.
- `requireAuth` verifies the token, loads `users` by `authId === sub` with a minimal projection (`_id`, `authId`, `role`, `status`), rejects missing profiles (401) and non-`active` users (403), and attaches `req.auth` and `req.user`.
- `requireRoles` / `requireAnyRole` / `requireVolunteerOrAdmin` / `requireAdmin` enforce backend authorization from the DB-loaded `req.user`, never from client input. Roles: `donor`, `volunteer`, `admin`.

## API Base URL

`http://localhost:<PORT>/api/v1` (`API_PREFIX = "/api/v1"`).

## Available Endpoints

Public endpoints (no auth):

| Method & Path | Description |
| --- | --- |
| `GET /api/v1/health` | 200 healthy if MongoDB ping succeeds, otherwise 503 (no secrets exposed) |
| `GET /api/v1/donations` | Paginated **pending** requests only, public projection (no private contact details); filters: `bloodGroup`, `recipientDistrict`, `recipientUpazila`, `page`, `limit` |
| `GET /api/v1/donors/search` | Paginated active donor directory; requires at least one of `bloodGroup`, `district`, `upazila` |
| `GET /api/v1/funding/total` | Aggregate successful funding total (`totalAmount`, `totalTransactions`, `currency`) |

Authenticated endpoints (`Authorization: Bearer <Better Auth JWT>`):

| Method & Path | Access | Description |
| --- | --- | --- |
| `GET /api/v1/users/me` | any active role | Own public profile |
| `PATCH /api/v1/users/me` | any active role | Update `name`, `avatar`, `bloodGroup`, `district`, `upazila` (email/role/status immutable) |
| `GET /api/v1/users` | admin | Paginated user list; `status` filter |
| `PATCH /api/v1/users/:id/status` | admin | Block/unblock another user |
| `PATCH /api/v1/users/:id/role` | admin | Change another user's role |
| `POST /api/v1/donations` | any active role | Create request (defaults `pending`; requester identity from auth) |
| `GET /api/v1/donations/my-requests` | any active role | Own created requests; `status` filter + pagination |
| `GET /api/v1/donations/:id` | admin/volunteer/requester/donor | Full request details |
| `PATCH /api/v1/donations/:id` | admin or requester (pending only) | Edit request fields |
| `DELETE /api/v1/donations/:id` | admin or requester (pending only) | Delete request |
| `PATCH /api/v1/donations/:id/accept` | donor | Atomically claim a pending request (`pending → inprogress`) |
| `PATCH /api/v1/donations/:id/status` | volunteer/admin (requester may only cancel) | Validated status transition; atomic conditional update |
| `POST /api/v1/funding/initiate` | any active role | Create `pending` funding via payment abstraction (currently 503) |
| `POST /api/v1/funding/validate` | admin | Server-side provider verification (currently 503) |
| `GET /api/v1/funding` | volunteer/admin | Paginated funding records; `status` filter |
| `GET /api/v1/dashboard/stats` | volunteer/admin | Totals: users, donors, successful funding, donation requests by status |
| `GET /api/v1/dashboard/donation-stats` | volunteer/admin | Donation stats by `period` (`7d`/`30d`/`90d`/`all`) and day |
| `POST /api/v1/chatbot/message` | any active role | AI response + medical disclaimer (currently 503 until AI env configured) |

Donation lifecycle: `pending → inprogress` (donor acceptance only), `pending|inprogress → canceled`, `inprogress → done`; `done` and `canceled` are terminal. Atomic MongoDB conditional updates prevent multiple donors accepting one request and guard edits, deletes, and status transitions.

## Development Commands

```bash
npm run dev           # tsx watch src/server.ts
npm run typecheck     # tsc --noEmit
npm run seed:admin -- user@example.com
```

## Production Build Commands

```bash
npm run build         # tsc -> dist/
npm start             # node dist/server.js
```

## Admin Seeding

After the admin user has registered via the frontend and their application `users` profile exists:

```bash
npm run seed:admin -- admin@example.com
# or: ADMIN_EMAIL=admin@example.com npm run seed:admin
```

The script reads Better Auth's `user` collection to confirm the email exists, finds the `users` profile, and idempotently sets **only** `role: "admin"`. It never creates an auth record or password and reports clearly if the auth user or profile is missing.

## Implementation Status

**Completed:** ESM/TypeScript foundation, env validation, centralized MongoDB connection + startup indexes, request logging with header redaction, Helmet/CORS/rate limiting, Zod validation middleware, centralized error handling, Better Auth JWKS JWT verification, authentication + profile loading, role authorization, user management, donation management, donor search, funding records/abstraction, dashboard aggregations, chatbot abstraction with medical disclaimer, admin seed script, health check, graceful shutdown.

**Credential-dependent / not yet integrated:**
- **Payment gateway**: `PaymentProvider` abstraction exists but no SSLCommerz/Stripe adapter or credentials; `/funding/initiate` and `/funding/validate` return 503. Client redirect success is never trusted.
- **AI provider**: set `AI_API_KEY`, `AI_API_URL`, `AI_MODEL` to enable `/chatbot/message`; otherwise returns 503. No fabricated AI responses or diagnoses.
- **Login/register**: owned by Better Auth in the frontend; `src/modules/auth/*` are empty placeholders.
- **Contacts module**: not part of the current project plan; no endpoint or collection.

**Verification available:** `npm run typecheck` and `npm run build`. There is **no** configured linter, formatter, or automated test suite — `npm test` is a failing placeholder stub.
