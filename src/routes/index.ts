import { Router } from "express";
import { getDB } from "../config/database.js";
import { sendSuccess } from "../shared/utils/api-response.js";

export const router = Router();

router.get("/health", async (_req, res) => {
  await getDB().command({ ping: 1 });
  sendSuccess(res, "Server is healthy", { database: "connected" });
});

// পরে: router.use("/auth", authRoutes);