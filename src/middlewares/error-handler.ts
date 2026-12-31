import type { ErrorRequestHandler, RequestHandler } from "express";
import { ZodError } from "zod";
import { AppError } from "../utils/app-error.js";
import { logger } from "../utils/logger.js";

export const notFound: RequestHandler = (req, _res, next) => {
  next(new AppError(404, `Route not found: ${req.method} ${req.originalUrl}`));
};

export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err instanceof ZodError) {
    res.status(400).json({ success: false, message: "Validation failed", errors: err.issues });
    return;
  }

  // AppError-এ statusCode, আর ভুল JSON-এর মতো Express error-এ status থাকে
  const status: number = err.statusCode ?? err.status ?? 500;

  if (status >= 500) logger.error(err);

  res.status(status).json({
    success: false,
    message: status >= 500 ? "Internal server error" : err.message,
  });
};