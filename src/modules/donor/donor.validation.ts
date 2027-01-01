import { z } from "zod";
import { BLOOD_GROUPS } from "../../shared/constants/index.js";
import { BadRequestError } from "../../shared/utils/app-error.js";
import type { DonorSearchQuery } from "./donor.types.js";

const donorSearchQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  bloodGroup: z.enum(BLOOD_GROUPS).optional(),
  district: z.string().trim().min(2).max(100).optional(),
  upazila: z.string().trim().min(2).max(100).optional(),
});

export function parseDonorSearchQuery(query: unknown): DonorSearchQuery {
  const result = donorSearchQuerySchema.safeParse(query);
  if (!result.success) {
    throw new BadRequestError(
      "Invalid search filters",
      result.error.issues.map((issue) => ({
        field: ["query", ...issue.path].join("."),
        message: issue.message,
      })),
    );
  }

  if (!result.data.bloodGroup && !result.data.district && !result.data.upazila) {
    throw new BadRequestError(
      "Provide at least one search filter: bloodGroup, district or upazila",
    );
  }

  return result.data;
}
