import type { RequestHandler } from "express";
import { sendSuccess } from "../../shared/utils/api-response.js";
import * as dashboardService from "./dashboard.service.js";

export const stats: RequestHandler = async (_req, res) => {
  const result = await dashboardService.getStats();
  sendSuccess(res, "Dashboard stats fetched", result);
};

export const donationStats: RequestHandler = async (req, res) => {
  const result = await dashboardService.getDonationStats(req.query);
  sendSuccess(res, "Donation stats fetched", result);
};
