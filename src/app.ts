import cors from "cors";
import express from "express";
import helmet from "helmet";
import { pinoHttp } from "pino-http";
import { API_PREFIX } from "./config/constants.js";
import { env } from "./config/env.js";
import { errorHandler } from "./middlewares/error-handler.js";
import { notFound } from "./middlewares/not-found.js";
import { router } from "./routes.js";
import { logger } from "./utils/logger.js";

export const app = express();

app.use(helmet());
app.use(cors({ origin: env.CORS_ORIGIN, credentials: true }));
app.use(pinoHttp({ logger }));
app.use(express.json({ limit: "1mb" }));

app.use(API_PREFIX, router);

// এই দুটো সবার শেষে থাকবে
app.use(notFound);
app.use(errorHandler);