import type { Request, RequestHandler } from "express";
import { getDB } from "../config/database.js";
import { verifyBetterAuthJwt, type VerifiedJwtPayload } from "../config/jwt.js";
import { COLLECTIONS } from "../shared/constants/index.js";
import { ForbiddenError, UnauthorizedError } from "../shared/utils/app-error.js";
import type { AuthenticatedUser } from "../shared/types/index.js";

declare global {
  namespace Express {
    interface Request {
      auth?: VerifiedJwtPayload;
      user?: AuthenticatedUser;
    }
  }
}

export function getAuthenticatedUser(req: Request): AuthenticatedUser {
  if (!req.user) throw new UnauthorizedError("Authentication required");
  return req.user;
}

// Only load the fields needed for authentication; never query passwords or unrelated profile data.
const USER_PROJECTION = { _id: 1, authId: 1, role: 1, status: 1 } as const;

/**
 * Authenticates Better Auth JWTs and resolves the application user profile.
 * Mount per protected route only — never globally, so public endpoints stay public.
 */
export const requireAuth: RequestHandler = async (req, _res, next) => {
  const header = req.headers.authorization;
  if (typeof header !== "string" || !header.startsWith("Bearer ")) {
    next(new UnauthorizedError("Missing or invalid authorization header"));
    return;
  }

  const token = header.slice("Bearer ".length).trim();
  if (!token) {
    next(new UnauthorizedError("Missing bearer token"));
    return;
  }

  try {
    const payload = await verifyBetterAuthJwt(token);
    const user = await getDB()
      .collection<AuthenticatedUser>(COLLECTIONS.USERS)
      .findOne({ authId: payload.sub }, { projection: USER_PROJECTION });

    if (!user) {
      next(new UnauthorizedError("User profile not found"));
      return;
    }

    if (user.status !== "active") {
      next(new ForbiddenError("Account is not active"));
      return;
    }

    req.auth = payload;
    req.user = user;
    next();
  } catch (error) {
    next(error);
  }
};
