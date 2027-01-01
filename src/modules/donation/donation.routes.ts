import { Router } from "express";
import { requireAuth } from "../../middleware/auth.js";
import { requireAnyRole, requireRoles } from "../../middleware/authorize.js";
import { validate } from "../../middleware/validate.js";
import * as donationController from "./donation.controller.js";
import {
  createDonationSchema,
  donationIdParamsSchema,
  updateDonationSchema,
  updateDonationStatusSchema,
} from "./donation.validation.js";

export const donationRoutes = Router();

// Public: pending requests only, with private details projected out.
donationRoutes.get("/", donationController.listPublic);

donationRoutes.use(requireAuth);

// Static path must precede /:id.
donationRoutes.get("/my-requests", requireAnyRole, donationController.listMyRequests);
donationRoutes.post(
  "/",
  requireAnyRole,
  validate({ body: createDonationSchema }),
  donationController.create,
);
donationRoutes.get(
  "/:id",
  requireAnyRole,
  validate({ params: donationIdParamsSchema }),
  donationController.getById,
);
donationRoutes.patch(
  "/:id/accept",
  requireRoles("donor"),
  validate({ params: donationIdParamsSchema }),
  donationController.accept,
);
donationRoutes.patch(
  "/:id/status",
  requireAnyRole,
  validate({ params: donationIdParamsSchema, body: updateDonationStatusSchema }),
  donationController.updateStatus,
);
donationRoutes.patch(
  "/:id",
  requireAnyRole,
  validate({ params: donationIdParamsSchema, body: updateDonationSchema }),
  donationController.update,
);
donationRoutes.delete(
  "/:id",
  requireAnyRole,
  validate({ params: donationIdParamsSchema }),
  donationController.remove,
);
