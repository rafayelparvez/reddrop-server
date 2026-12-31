import { Router } from "express";

export const router = Router();

router.get("/health", (_req, res) => {
  res.json({ success: true, message: "RedDrop API is running" });
});

// পরে: router.use("/auth", authRoutes);