import { z } from "zod";
import { BLOOD_GROUPS, USER_ROLES, USER_STATUSES } from "../../shared/constants/index.js";
import { BadRequestError } from "../../shared/utils/app-error.js";
import type { ListUsersQuery } from "./user.types.js";

const nameSchema = z.string().trim().min(2).max(100);
const emailSchema = z.email().trim().toLowerCase().max(254);
const avatarSchema = z.url().max(500);
const locationSchema = z.string().trim().min(1).max(100);

/** Strict: email, role, status, authId and unknown keys cannot be changed via profile updates. */
export const updateProfileSchema = z
  .object({
    name: nameSchema.optional(),
    avatar: avatarSchema.optional(),
    bloodGroup: z.enum(BLOOD_GROUPS).optional(),
    district: locationSchema.optional(),
    upazila: locationSchema.optional(),
  })
  .strict()
  .refine((data) => Object.keys(data).length > 0, { message: "No fields to update" });

export const createProfileSchema = z
  .object({
    authId: z.string().min(1),
    name: nameSchema,
    email: emailSchema,
    avatar: avatarSchema.optional(),
    bloodGroup: z.enum(BLOOD_GROUPS).optional(),
    district: locationSchema.optional(),
    upazila: locationSchema.optional(),
  })
  .strict();

export const userIdParamsSchema = z.object({
  id: z.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid user ID"),
});

export const updateStatusSchema = z.object({ status: z.enum(USER_STATUSES) }).strict();

export const updateRoleSchema = z.object({ role: z.enum(USER_ROLES) }).strict();

const listUsersQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  status: z.enum(USER_STATUSES).optional(),
});

export function parseListUsersQuery(query: unknown): ListUsersQuery {
  const result = listUsersQuerySchema.safeParse(query);
  if (!result.success) {
    throw new BadRequestError(
      "Invalid query parameters",
      result.error.issues.map((issue) => ({
        field: ["query", ...issue.path].join("."),
        message: issue.message,
      })),
    );
  }
  return result.data;
}
