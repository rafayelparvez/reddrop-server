import type { RequestHandler } from "express";
import { sendSuccess } from "../../shared/utils/api-response.js";
import * as donorService from "./donor.service.js";

export const search: RequestHandler = async (req, res) => {
  const result = await donorService.searchDonors(req.query);
  sendSuccess(res, "Donors fetched", result);
};
