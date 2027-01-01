import { Router } from "express";
import { getDB } from "../config/database.js";
import { donationRoutes } from "../modules/donation/donation.routes.js";
import { userRoutes } from "../modules/user/user.routes.js";
import { sendSuccess } from "../shared/utils/api-response.js";

export const router = Router();

router.get("/health", async (_req, res) => {
  await getDB().command({ ping: 1 });
  sendSuccess(res, "Server is healthy", { database: "connected" });
});

router.use("/users", userRoutes);
router.use("/donations", donationRoutes);