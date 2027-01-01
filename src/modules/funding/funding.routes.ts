import { Router } from "express";
import { requireAuth } from "../../middleware/auth.js";
import { requireAdmin, requireAnyRole, requireVolunteerOrAdmin } from "../../middleware/authorize.js";
import { validate } from "../../middleware/validate.js";
import * as fundingController from "./funding.controller.js";
import { initiateFundingSchema, validateFundingSchema } from "./funding.validation.js";

export const fundingRoutes = Router();

// Public aggregate of successful funding only — no private records.
fundingRoutes.get("/total", fundingController.total);

fundingRoutes.post(
  "/initiate",
  requireAuth,
  requireAnyRole,
  validate({ body: initiateFundingSchema }),
  fundingController.initiate,
);
fundingRoutes.post(
  "/validate",
  requireAuth,
  requireAdmin,
  validate({ body: validateFundingSchema }),
  fundingController.validate,
);
fundingRoutes.get("/", requireAuth, requireVolunteerOrAdmin, fundingController.list);
