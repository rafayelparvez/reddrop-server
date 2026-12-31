import { app } from "./app.js";
import { closeDB, connectDB } from "./config/db.js";
import { env } from "./config/env.js";
import { createIndexes } from "./config/indexes.js";
import { logger } from "./utils/logger.js";

async function startServer() {
  const db = await connectDB();
  await createIndexes(db);

  const server = app.listen(env.PORT, (error) => {
    if (error) {
      logger.error(error);
      process.exit(1);
    }
    logger.info(`Server running on http://localhost:${env.PORT}`);
  });

  const shutdown = () => {
    server.close(async () => {
      await closeDB();
      process.exit(0);
    });
  };

  process.once("SIGINT", shutdown);
  process.once("SIGTERM", shutdown);
}

startServer().catch((error) => {
  logger.error(error, "Failed to start server");
  process.exit(1);
});