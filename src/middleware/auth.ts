import type { RequestHandler } from "express";
import { verifyBetterAuthJwt, type VerifiedJwtPayload } from "../config/jwt.js";
import { UnauthorizedError } from "../shared/utils/app-error.js";

declare global {
  namespace Express {
    interface Request {
      auth?: VerifiedJwtPayload;
    }
  }
}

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
    req.auth = await verifyBetterAuthJwt(token);
    next();
  } catch (error) {
    next(error);
  }
};
