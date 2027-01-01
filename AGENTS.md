# AGENTS.md

## Stack & commands
- ESM TypeScript (`"type": "module"`, `moduleResolution: NodeNext`) + Express 5, official `mongodb` driver, Zod 4, `jose`, `pino`.
- `npm run dev` → `tsx watch src/server.ts`; `npm run build` → `tsc` into `dist/`; `npm start` → `node dist/server.js`; `npm run typecheck` → `tsc --noEmit`.
- No lint, formatter, or test setup: `npm test` is a stub that exits 1. Use `npm run typecheck` as the verification step.
- NodeNext requires `.js` extensions on every relative import in `.ts` files.

## Env & runtime prerequisites
- `.env` is gitignored (template: `.env.example`) and already present locally; don't overwrite it. MongoDB must be running at `MONGODB_URI` (default `mongodb://localhost:27017/reddrop`; DB name comes from the URI).
- `src/config/env.ts` imports `dotenv/config` and validates with Zod at module load; invalid env calls `process.exit(1)`. `JWT_SECRET` ≥ 32 chars, `CORS_ORIGIN` must be a valid URL, `MONGODB_URI` must start with `mongodb`.
- `src/config/database.ts` holds a module-level `MongoClient`; `getDB()` throws if `connectDB()` wasn't called. Start via `src/server.ts`, not by importing `src/app.ts` alone.

## Wiring & conventions
- `src/server.ts`: `connectDB()` → `createIndexes(db)` → `app.listen(env.PORT)` → SIGINT/SIGTERM closes server then DB.
- `src/app.ts`: requestLogger, `helmet()`, `cors` (env.CORS_ORIGIN, credentials), `apiLimiter`, `express.json({ limit: "1mb" })`, router at `API_PREFIX` (`/api/v1`), then `notFound` and `errorHandler` **last**.
- `src/config/indexes.ts` creates a unique `users.email` index and compound indexes at startup; MongoDB duplicate-key 11000 becomes HTTP 409 in `errorHandler`.
- Throw `AppError` subclasses from `src/shared/utils/app-error.ts` (`BadRequest`, `Unauthorized`, `Forbidden`, `NotFound`, `Conflict`). `errorHandler` also maps `ZodError` → 400 with `errors: [{ field, message }]` and 4xx Express errors; responses follow `{ success, message, errors? }`.
- Only implemented endpoint is `GET /api/v1/health` (pings DB). `src/routes/index.ts` has a commented `router.use("/auth", authRoutes)` placeholder; `src/modules/{auth,user}/*` and `src/middleware/{auth,validate}.ts` are empty files.
- `src/shared/utils/logger.ts` uses pino with redacted auth/cookie headers and `pino-pretty` transport in `development`.

## Current working-tree caveat
- An uncommitted reorg moved `src/middlewares/` → `src/middleware/`, `src/utils/` → `src/shared/utils/`, `src/config/constants.ts` → `src/shared/constants/index.ts`, `src/config/db.ts` → `src/config/database.ts`, and `src/routes.ts` → `src/routes/index.ts`, but did not update imports. Baseline `npm run typecheck` currently fails with 11 `TS2307` errors; `src/app.ts` also imports missing `src/middleware/rate-limit.ts` and `src/middleware/request-logger.ts` (`pino-http` is installed; committed HEAD used `pinoHttp({ logger })`). Fix imports against the current paths rather than recreating old directories.
