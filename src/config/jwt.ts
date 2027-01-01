import { createRemoteJWKSet, jwtVerify, type JWTPayload } from "jose";
import { UnauthorizedError } from "../shared/utils/app-error.js";
import { env } from "./env.js";

/**
 * Verifies JWTs issued by the Better Auth JWT plugin (/api/auth/token),
 * not opaque Better Auth session cookies.
 */
const jwks = createRemoteJWKSet(new URL(env.BETTER_AUTH_JWKS_URL), {
  // Prevent repeated JWKS fetches on unknown/invalid kids while still allowing key rotation.
  cooldownDuration: 30_000,
});

export type VerifiedJwtPayload = JWTPayload & { sub: string };

export async function verifyBetterAuthJwt(token: string): Promise<VerifiedJwtPayload> {
  try {
    const { payload } = await jwtVerify(token, jwks, {
      issuer: env.BETTER_AUTH_ISSUER,
      audience: env.BETTER_AUTH_AUDIENCE,
    });

    if (typeof payload.sub !== "string" || payload.sub.length === 0) {
      throw new UnauthorizedError("Invalid token");
    }

    return { ...payload, sub: payload.sub };
  } catch (error) {
    // Covers expired tokens, bad signatures, unknown kids, JWKS fetch failures,
    // and issuer/audience mismatches — never expose the token or error details.
    if (error instanceof UnauthorizedError) throw error;
    throw new UnauthorizedError("Invalid or expired token");
  }
}
