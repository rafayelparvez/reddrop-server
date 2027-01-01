import { Router } from "express";
import { requireAuth } from "../../middleware/auth.js";
import { requireAdmin, requireAnyRole } from "../../middleware/authorize.js";
import { validate } from "../../middleware/validate.js";
import * as userController from "./user.controller.js";
import {
  updateProfileSchema,
  updateRoleSchema,
  updateStatusSchema,
  userIdParamsSchema,
} from "./user.validation.js";

export const userRoutes = Router();

userRoutes.use(requireAuth);

userRoutes.get("/me", requireAnyRole, userController.getMe);
userRoutes.patch(
  "/me",
  requireAnyRole,
  validate({ body: updateProfileSchema }),
  userController.updateMe,
);

userRoutes.get("/", requireAdmin, userController.listUsers);
userRoutes.patch(
  "/:id/status",
  requireAdmin,
  validate({ params: userIdParamsSchema, body: updateStatusSchema }),
  userController.updateStatus,
);
userRoutes.patch(
  "/:id/role",
  requireAdmin,
  validate({ params: userIdParamsSchema, body: updateRoleSchema }),
  userController.updateRole,
);
