import { pinoHttp } from "pino-http";
import { logger } from "../shared/utils/logger.js";

export const requestLogger = pinoHttp({ logger });
