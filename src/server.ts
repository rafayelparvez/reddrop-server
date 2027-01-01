import { app } from "./app.js";
import { closeDB, connectDB } from "./config/database.js";
import { env } from "./config/env.js";
import { createIndexes } from "./config/indexes.js";
import { logger } from "./shared/utils/logger.js";

async function startServer() {
  const db = await connectDB();
  await createIndexes(db);

  const server = app.listen(env.PORT, () => {
    logger.info(`Server running on http://localhost:${env.PORT}`);
  });

  server.on("error", (error) => {
    logger.error(error, "HTTP server error");
    process.exit(1);
  });

  let shuttingDown = false;
  const shutdown = (signal: "SIGINT" | "SIGTERM") => {
    if (shuttingDown) return;
    shuttingDown = true;
    logger.info(`Received ${signal}, shutting down gracefully`);

    server.close(async (error) => {
      try {
        if (error) throw error;
        await closeDB();
        process.exit(0);
      } catch (closeError) {
        logger.error(closeError, "Error during graceful shutdown");
        process.exit(1);
      }
    });
    server.closeIdleConnections();
  };

  process.once("SIGINT", () => shutdown("SIGINT"));
  process.once("SIGTERM", () => shutdown("SIGTERM"));
}

startServer().catch((error) => {
  logger.error(error, "Failed to start server");
  process.exit(1);
});
