import { Router } from "express";
import { requireAuth } from "../../middleware/auth.js";
import { requireVolunteerOrAdmin } from "../../middleware/authorize.js";
import * as dashboardController from "./dashboard.controller.js";

export const dashboardRoutes = Router();

dashboardRoutes.use(requireAuth, requireVolunteerOrAdmin);

dashboardRoutes.get("/stats", dashboardController.stats);
dashboardRoutes.get("/donation-stats", dashboardController.donationStats);
