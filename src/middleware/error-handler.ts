import type { ErrorRequestHandler } from "express";
import { MongoServerError } from "mongodb";
import { ZodError } from "zod";
import { AppError } from "../shared/utils/app-error.js";
import { errorResponse } from "../shared/utils/api-response.js";
import { logger } from "../shared/utils/logger.js";

type ClientError = { status: number; type?: string };

function isClientError(err: unknown): err is ClientError {
  if (typeof err !== "object" || err === null) return false;
  const status = (err as { status?: unknown }).status;
  return typeof status === "number" && status >= 400 && status < 500;
}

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
  } else if (isClientError(err)) {
    // Malformed JSON, oversized body, etc. — use generic messages, never echo err.message
    status = err.status;
    message =
      err.type === "entity.parse.failed"
        ? "Invalid JSON body"
        : err.type === "entity.too.large"
          ? "Request body too large"
          : "Bad request";
  }

  if (status >= 500) logger.error(err);

  res.status(status).json(errorResponse(message, errors));
};
