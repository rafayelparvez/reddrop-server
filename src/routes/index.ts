import { Router } from "express";
import { getDB } from "../config/database.js";

export const router = Router();

router.get("/health", async (_req, res) => {
  await getDB().command({ ping: 1 });
  res.json({ success: true, database: "connected" });
});

// পরে: router.use("/auth", authRoutes);