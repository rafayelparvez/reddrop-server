import type { Response } from "express";
import type { ApiErrorResponse, ApiSuccessResponse } from "../types/index.js";

export function successResponse<TData>(message: string, data?: TData): ApiSuccessResponse<TData> {
  return data === undefined
    ? { success: true, message }
    : { success: true, message, data };
}

export function errorResponse(message: string, errors?: unknown): ApiErrorResponse {
  if (errors === undefined) return { success: false, message };
  return {
    success: false,
    message,
    errors: Array.isArray(errors) ? errors : [errors],
  };
}

export function sendSuccess<TData>(
  res: Response,
  message: string,
  data?: TData,
  statusCode = 200,
) {
  return res.status(statusCode).json(successResponse(message, data));
}

export function sendError(
  res: Response,
  statusCode: number,
  message: string,
  errors?: unknown,
) {
  return res.status(statusCode).json(errorResponse(message, errors));
}
