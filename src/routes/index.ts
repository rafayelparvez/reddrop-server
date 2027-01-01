import { Router } from "express";
import { getDB } from "../config/database.js";
import { chatbotRoutes } from "../modules/chatbot/chatbot.routes.js";
import { dashboardRoutes } from "../modules/dashboard/dashboard.routes.js";
import { donorRoutes } from "../modules/donor/donor.routes.js";
import { donationRoutes } from "../modules/donation/donation.routes.js";
import { fundingRoutes } from "../modules/funding/funding.routes.js";
import { userRoutes } from "../modules/user/user.routes.js";
import { sendSuccess } from "../shared/utils/api-response.js";

export const router = Router();

router.get("/health", async (_req, res) => {
  await getDB().command({ ping: 1 });
  sendSuccess(res, "Server is healthy", { database: "connected" });
});

router.use("/users", userRoutes);
router.use("/donations", donationRoutes);
router.use("/donors", donorRoutes);
router.use("/funding", fundingRoutes);
router.use("/dashboard", dashboardRoutes);
router.use("/chatbot", chatbotRoutes);