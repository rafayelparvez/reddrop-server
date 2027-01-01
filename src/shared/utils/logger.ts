import { pino } from "pino";
import { env } from "../../config/env.js";

export const logger = pino({
  redact: [
    "req.headers.cookie",
    "req.headers.authorization",
    'res.headers["set-cookie"]',
  ],
  ...(env.NODE_ENV === "development"
    ? { transport: { target: "pino-pretty" } }
    : {}),
});