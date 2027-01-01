import { rateLimit } from "express-rate-limit";
import { AppError } from "../shared/utils/app-error.js";

export const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 100,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  handler: (_req, _res, next) => {
    next(new AppError(429, "Too many requests"));
  },
});
