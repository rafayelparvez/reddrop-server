import { z } from "zod";
import {
  BLOOD_GROUPS,
  REQUEST_STATUSES,
} from "../../shared/constants/index.js";
import { BadRequestError } from "../../shared/utils/app-error.js";
import type { DonationListQuery } from "./donation.types.js";

const donationDateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Expected YYYY-MM-DD")
  .refine((value) => {
    const [year, month, day] = value.split("-").map(Number);
    const date = new Date(Date.UTC(year, month - 1, day));
    return (
      date.getUTCFullYear() === year &&
      date.getUTCMonth() === month - 1 &&
      date.getUTCDate() === day
    );
  }, "Invalid date");

const donationTimeSchema = z
  .string()
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Expected HH:mm (24-hour)");

const donationFields = {
  recipientName: z.string().trim().min(2).max(100),
  recipientDistrict: z.string().trim().min(2).max(100),
  recipientUpazila: z.string().trim().min(2).max(100),
  hospitalName: z.string().trim().min(2).max(150),
  fullAddress: z.string().trim().min(5).max(500),
  bloodGroup: z.enum(BLOOD_GROUPS),
  donationDate: donationDateSchema,
  donationTime: donationTimeSchema,
  requestMessage: z.string().trim().max(1000).optional(),
};

/** Strict: requester identity and status/donor fields never come from the client. */
export const createDonationSchema = z.object(donationFields).strict();

export const updateDonationSchema = z
  .object({
    recipientName: donationFields.recipientName.optional(),
    recipientDistrict: donationFields.recipientDistrict.optional(),
    recipientUpazila: donationFields.recipientUpazila.optional(),
    hospitalName: donationFields.hospitalName.optional(),
    fullAddress: donationFields.fullAddress.optional(),
    bloodGroup: donationFields.bloodGroup.optional(),
    donationDate: donationFields.donationDate.optional(),
    donationTime: donationFields.donationTime.optional(),
    requestMessage: donationFields.requestMessage,
  })
  .strict()
  .refine((data) => Object.keys(data).length > 0, { message: "No fields to update" });

export const updateDonationStatusSchema = z
  .object({ status: z.enum(REQUEST_STATUSES) })
  .strict();

export const donationIdParamsSchema = z.object({
  id: z.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid donation ID"),
});

const donationListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  bloodGroup: z.enum(BLOOD_GROUPS).optional(),
  recipientDistrict: z.string().trim().min(1).max(100).optional(),
  recipientUpazila: z.string().trim().min(1).max(100).optional(),
  status: z.enum(REQUEST_STATUSES).optional(),
});

export function parseDonationListQuery(query: unknown): DonationListQuery {
  const result = donationListQuerySchema.safeParse(query);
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
