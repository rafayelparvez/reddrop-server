import type { RequestHandler } from "express";
import { getAuthenticatedUser } from "../../middleware/auth.js";
import { sendSuccess } from "../../shared/utils/api-response.js";
import * as fundingService from "./funding.service.js";

export const initiate: RequestHandler = async (req, res) => {
  const funding = await fundingService.initiateFunding(getAuthenticatedUser(req), req.body);
  sendSuccess(res, "Funding initiated", funding, 201);
};

export const validate: RequestHandler = async (req, res) => {
  const funding = await fundingService.validateFunding(req.body);
  sendSuccess(res, "Funding verified", funding);
};

export const list: RequestHandler = async (req, res) => {
  const result = await fundingService.listFunding(req.query);
  sendSuccess(res, "Funding records fetched", result);
};

export const total: RequestHandler = async (_req, res) => {
  const result = await fundingService.getFundingTotal();
  sendSuccess(res, "Total successful funding fetched", result);
};
