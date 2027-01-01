import { Router } from "express";
import { getDB } from "../config/database.js";
import { chatbotRoutes } from "../modules/chatbot/chatbot.routes.js";
import { dashboardRoutes } from "../modules/dashboard/dashboard.routes.js";
import { donorRoutes } from "../modules/donor/donor.routes.js";
import { donationRoutes } from "../modules/donation/donation.routes.js";
import { fundingRoutes } from "../modules/funding/funding.routes.js";
import { userRoutes } from "../modules/user/user.routes.js";
import { sendError, sendSuccess } from "../shared/utils/api-response.js";

export const router = Router();

router.get("/health", async (_req, res) => {
  let databaseConnected = false;
  try {
    await getDB().command({ ping: 1 });
    databaseConnected = true;
  } catch {
    databaseConnected = false;
  }

  if (databaseConnected) {
    sendSuccess(res, "Server is healthy", { status: "ok", database: "connected" });
  } else {
    sendError(res, 503, "Service unavailable", [
      { field: "database", message: "MongoDB is disconnected" },
    ]);
  }
});

router.use("/users", userRoutes);
router.use("/donations", donationRoutes);
router.use("/donors", donorRoutes);
router.use("/funding", fundingRoutes);
router.use("/dashboard", dashboardRoutes);
router.use("/chatbot", chatbotRoutes);