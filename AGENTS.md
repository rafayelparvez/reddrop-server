# AGENTS.md

## Stack & commands
- ESM TypeScript (`"type": "module"`, `moduleResolution: NodeNext`) + Express 5, official `mongodb` driver, Zod 4, `jose`, `pino`.
- `npm run dev` → `tsx watch src/server.ts`; `npm run build` → `tsc` into `dist/`; `npm start` → `node dist/server.js`; `npm run typecheck` → `tsc --noEmit`.
- No lint, formatter, or test setup: `npm test` is a stub that exits 1. Use `npm run typecheck` as the verification step.
- NodeNext requires `.js` extensions on every relative import in `.ts` files.

## Env & runtime prerequisites
- `.env` is gitignored (template: `.env.example`) and already present locally; don't overwrite it. MongoDB must be running at `MONGODB_URI` (default `mongodb://localhost:27017/reddrop`; DB name comes from the URI).
- `src/config/env.ts` imports `dotenv/config` and validates with Zod at module load; invalid env calls `process.exit(1)`. Requires `MONGODB_URI` (`mongodb*`), `CORS_ORIGIN` (URL), `BETTER_AUTH_URL` and `BETTER_AUTH_JWKS_URL` (URLs); `BETTER_AUTH_ISSUER` / `BETTER_AUTH_AUDIENCE` default to `BETTER_AUTH_URL`. `.env` has the old `JWT_SECRET`/`JWT_EXPIRES_IN` keys but Better Auth JWKS verification does not use them.
- `src/config/database.ts` holds a module-level `MongoClient`; `getDB()` throws if `connectDB()` wasn't called. Start via `src/server.ts`, not by importing `src/app.ts` alone.

## Wiring & conventions
- `src/server.ts`: `connectDB()` → `createIndexes(db)` → `app.listen(env.PORT)` → SIGINT/SIGTERM closes HTTP server (including idle connections) then DB; shutdown errors are logged and exit 1.
- `npm run seed:admin -- <email>` (or `ADMIN_EMAIL=<email>`) runs `src/scripts/seed-admin.ts`: verifies the email exists in Better Auth's `user` collection, finds the `users` profile, and idempotently sets only `role: "admin"`. No auth record or password is created.
- `src/app.ts`: requestLogger, `helmet()`, `cors` (env.CORS_ORIGIN, credentials), `apiLimiter`, `express.json({ limit: "1mb" })`, router at `API_PREFIX` (`/api/v1`), then `notFound` and `errorHandler` **last**.
- `src/config/indexes.ts` creates a unique `users.email` index and compound indexes at startup; MongoDB duplicate-key 11000 becomes HTTP 409 in `errorHandler`.
- Throw `AppError` subclasses from `src/shared/utils/app-error.ts` (`BadRequest`, `Unauthorized`, `Forbidden`, `NotFound`, `Conflict`). `errorHandler` also maps `ZodError` → 400 with `errors: [{ field, message }]` and 4xx Express errors; responses follow `{ success, message, errors? }` via `src/shared/utils/api-response.ts`. Shared types live in `src/shared/types/index.ts`; constants (roles, statuses, blood groups, `COLLECTIONS`, `API_PREFIX`) in `src/shared/constants/index.ts`.
- Auth tokens are Better Auth JWT plugin tokens (`/api/auth/token`), verified via JWKS in `src/config/jwt.ts` (`verifyBetterAuthJwt`). Standard Better Auth session cookies are not JWTs. `requireAuth` (`src/middleware/auth.ts`) verifies the Bearer token, loads the `users` profile by `authId === payload.sub` with a minimal projection, rejects missing/inactive profiles, and attaches `req.auth` + `req.user` (`AuthenticatedUser` in `src/shared/types/index.ts`). Mount per protected route only.
- Role authorization lives in `src/middleware/authorize.ts` (`requireRoles(...roles)`, `requireAnyRole`, `requireVolunteerOrAdmin`, `requireAdmin`); chain after `requireAuth` on protected routes: donor → own profile, volunteer/admin → view/update donation requests, admin → user/role management. Public routes stay unauthenticated.
- Better Auth `user` IDs (JWT `sub`, string) map to `users.authId`; application profiles have their own ObjectId `_id`. Do not treat `sub` as an ObjectId. Profile endpoints project out `authId` and all Better Auth internals.
- `src/modules/user/` implements `/api/v1/users` (`GET/PATCH /me`, admin `GET /`, `PATCH /:id/status`, `PATCH /:id/role`) via `user.{types,validation,repository,service,controller,routes}.ts`. New profiles default to `role: "donor"`, `status: "active"`; users cannot change own role/status; `auth` module files remain empty placeholders.
- `src/modules/donation/` implements `/api/v1/donations` (`donation.{types,validation,repository,service,controller,routes}.ts`): public `GET /` returns pending requests with a private-detail-free projection; all other routes require auth. Lifecycle: `pending → inprogress` (atomic donor accept only), `pending/inprogress → canceled`, `inprogress → done`; `done`/`canceled` are terminal. Atomic conditional updates guard acceptance, edits, deletes, and status transitions.
- `src/modules/donor/` (`GET /api/v1/donors/search`, public): requires at least one of `bloodGroup`, `district`, `upazila`; returns paginated active donor profiles with blood/location fields only.
- `src/modules/funding/` + `src/services/payment/payment.service.ts`: `POST /initiate` (auth), `POST /validate` (admin, server-side provider verification only), `GET /` (volunteer/admin), `GET /total` (public successful sum). Payment provider is unconfigured → 503; never trust redirect success. Unique `transactionId` index + atomic pending→success/failed update prevent duplicates.
- `src/modules/dashboard/` (`GET /stats`, `GET /donation-stats`; volunteer/admin): aggregation-based totals and period (`7d`/`30d`/`90d`/`all`) donation breakdowns.
- `src/modules/chatbot/` + `src/services/ai/ai.service.ts`: `POST /message` (auth); optional `AI_API_KEY` + `AI_API_URL` + `AI_MODEL` (OpenAI-compatible); returns 503 `ServiceUnavailableError` when unconfigured, always includes `MEDICAL_DISCLAIMER`. No contact module exists.
- `GET /api/v1/health` returns 200 `{ success: true, message, data: { status: "ok", database: "connected" } }` only when `ping` succeeds, otherwise 503 `{ success: false, message: "Service unavailable", errors: [...] }`; never exposes connection strings.
- Public endpoints: `GET /api/v1/health`, `GET /api/v1/donations`, `GET /api/v1/donors/search`, `GET /api/v1/funding/total`; `requireAuth` is not mounted globally.
- `src/shared/utils/logger.ts` uses pino with redacted auth/cookie headers and `pino-pretty` transport in `development`.
