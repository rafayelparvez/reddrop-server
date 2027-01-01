import { z } from "zod";
import { FUNDING_STATUSES } from "../../shared/constants/index.js";
import { BadRequestError } from "../../shared/utils/app-error.js";
import type { FundingListQuery } from "./funding.types.js";

/** Strict: never accept client-supplied transactionId or payment status. */
export const initiateFundingSchema = z
  .object({ amount: z.number().int().min(1).max(1_000_000) })
  .strict();

export const validateFundingSchema = z
  .object({ transactionId: z.string().trim().min(1).max(100) })
  .strict();

const listFundingQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  status: z.enum(FUNDING_STATUSES).optional(),
});

export function parseFundingListQuery(query: unknown): FundingListQuery {
  const result = listFundingQuerySchema.safeParse(query);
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
