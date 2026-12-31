import type { ErrorRequestHandler } from "express";
import { MongoServerError } from "mongodb";
import { ZodError } from "zod";
import { AppError } from "../utils/app-error.js";
import { logger } from "../utils/logger.js";

export const errorHandler: ErrorRequestHandler = (err, _req, res, next) => {
  if (res.headersSent) {
    next(err);
    return;
  }

  let status = 500;
  let message = "Internal server error";
  let errors: unknown;

  if (err instanceof AppError) {
    status = err.statusCode;
    message = err.message;
    errors = err.errors;
  } else if (err instanceof ZodError) {
    status = 400;
    message = "Validation failed";
    errors = err.issues.map((i) => ({ field: i.path.join("."), message: i.message }));
  } else if (err instanceof MongoServerError && err.code === 11000) {
    status = 409;
    message = "Resource already exists";
  } else if (err.status >= 400 && err.status < 500) {
    // ভুল JSON, বেশি বড় body ইত্যাদি
    status = err.status;
    message = err.message;
  }

  if (status >= 500) logger.error(err);

  res.status(status).json({ success: false, message, ...(errors ? { errors } : {}) });
};