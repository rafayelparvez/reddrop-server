import type { RequestHandler } from "express";
import { AppError } from "../shared/utils/app-error.js";

const WINDOW_MS = 15 * 60 * 1000;
const MAX_REQUESTS = 100;

const hits = new Map<string, { count: number; resetAt: number }>();

const cleanup = setInterval(() => {
  const now = Date.now();
  for (const [ip, entry] of hits) {
    if (entry.resetAt <= now) hits.delete(ip);
  }
}, WINDOW_MS);
cleanup.unref();

export const apiLimiter: RequestHandler = (req, _res, next) => {
  const now = Date.now();
  const key = req.ip ?? "unknown";
  const entry = hits.get(key);

  if (!entry || entry.resetAt <= now) {
    hits.set(key, { count: 1, resetAt: now + WINDOW_MS });
    next();
    return;
  }

  entry.count += 1;
  if (entry.count > MAX_REQUESTS) {
    next(new AppError(429, "Too many requests"));
    return;
  }

  next();
};
