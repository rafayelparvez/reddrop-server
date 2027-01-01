import cors from "cors";
import express from "express";
import helmet from "helmet";
import { corsOptions } from "./config/cors.js";
import { errorHandler } from "./middleware/error-handler.js";
import { notFound } from "./middleware/not-found.js";
import { apiLimiter } from "./middleware/rate-limit.js";
import { requestLogger } from "./middleware/request-logger.js";
import { router } from "./routes/index.js";
import { API_PREFIX } from "./shared/constants/index.js";

export const app = express();

app.use(requestLogger);
app.use(helmet());
app.use(cors(corsOptions));
app.use(apiLimiter);
app.use(express.json({ limit: "1mb" }));

app.use(API_PREFIX, router);

app.get("/", (_req, res) => {
  res.json({ success: true, message: "Server is running" });
});

// এই দুটো সবার শেষে থাকবে
app.use(notFound);
app.use(errorHandler);


