import type { RequestHandler } from "express";
import { USER_ROLES, type UserRole } from "../shared/constants/index.js";
import { ForbiddenError, UnauthorizedError } from "../shared/utils/app-error.js";

/**
 * Role check for routes already protected by requireAuth.
 * Uses req.user loaded from MongoDB, never client-provided role data.
 */
export function requireRoles(...allowedRoles: UserRole[]): RequestHandler {
  if (allowedRoles.length === 0) {
    throw new Error("requireRoles requires at least one role");
  }

  return (req, _res, next) => {
    // 401: authentication was not applied (not a permission failure).
    if (!req.user) {
      next(new UnauthorizedError("Authentication required"));
      return;
    }

    // Defense in depth against blocked/inactive profiles.
    if (req.user.status !== "active") {
      next(new ForbiddenError("Account is not active"));
      return;
    }

    // 403: authenticated, but role is not permitted.
    if (!allowedRoles.includes(req.user.role)) {
      next(new ForbiddenError("Insufficient permissions"));
      return;
    }

    next();
  };
}

/** Any active authenticated role (e.g. donor accessing own profile). */
export const requireAnyRole = requireRoles(...USER_ROLES);

/** View all donation requests, update donation statuses. */
export const requireVolunteerOrAdmin = requireRoles("volunteer", "admin");

/** User/role management and other admin-only operations. */
export const requireAdmin = requireRoles("admin");
