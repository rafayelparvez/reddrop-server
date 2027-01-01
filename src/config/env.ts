import "dotenv/config";
import { z } from "zod";

const envSchema = z
  .object({
    NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
    PORT: z.coerce.number().int().positive().default(3000),
    MONGODB_URI: z.string().startsWith("mongodb"),
    CORS_ORIGIN: z.url(),
    BETTER_AUTH_URL: z.url(),
    BETTER_AUTH_JWKS_URL: z.url(),
    BETTER_AUTH_ISSUER: z.string().min(1).optional(),
    BETTER_AUTH_AUDIENCE: z.string().min(1).optional(),
    AI_API_KEY: z.string().min(1).optional(),
    AI_API_URL: z.url().optional(),
    AI_MODEL: z.string().min(1).optional(),
  })
  .transform((parsed) => ({
    ...parsed,
    // Better Auth defaults both iss and aud to its baseURL unless overridden in the JWT plugin.
    BETTER_AUTH_ISSUER: parsed.BETTER_AUTH_ISSUER ?? parsed.BETTER_AUTH_URL,
    BETTER_AUTH_AUDIENCE: parsed.BETTER_AUTH_AUDIENCE ?? parsed.BETTER_AUTH_URL,
  }));

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error("Invalid environment variables:");
  console.error(z.prettifyError(parsed.error));
  process.exit(1);
}

export const env = parsed.data;
