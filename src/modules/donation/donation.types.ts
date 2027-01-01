import type { ObjectId } from "mongodb";
import type { BloodGroup, RequestStatus } from "../../shared/constants/index.js";
import type { BaseDocument } from "../../shared/types/index.js";

/** Full donation request stored in `donationRequests`; contains private contact details. */
export interface DonationDocument extends BaseDocument {
  requesterId: ObjectId;
  requesterName: string;
  requesterEmail: string;
  recipientName: string;
  recipientDistrict: string;
  recipientUpazila: string;
  hospitalName: string;
  fullAddress: string;
  bloodGroup: BloodGroup;
  donationDate: string;
  donationTime: string;
  requestMessage?: string;
  donationStatus: RequestStatus;
  donorId?: ObjectId;
  donorName?: string;
  donorEmail?: string;
}

/** Unauthenticated listing view: no requester/donor identity, address, or message. */
export type DonationPublic = Pick<
  DonationDocument,
  | "_id"
  | "bloodGroup"
  | "recipientDistrict"
  | "recipientUpazila"
  | "hospitalName"
  | "donationDate"
  | "donationTime"
  | "donationStatus"
  | "createdAt"
  | "updatedAt"
>;

export type DonationEditableFields = Partial<
  Pick<
    DonationDocument,
    | "recipientName"
    | "recipientDistrict"
    | "recipientUpazila"
    | "hospitalName"
    | "fullAddress"
    | "bloodGroup"
    | "donationDate"
    | "donationTime"
    | "requestMessage"
  >
>;

export interface DonationListQuery {
  page: number;
  limit: number;
  bloodGroup?: BloodGroup;
  recipientDistrict?: string;
  recipientUpazila?: string;
  status?: RequestStatus;
}

/** Allowed donation status transitions; done and canceled are terminal. */
export const ALLOWED_DONATION_TRANSITIONS: Record<RequestStatus, readonly RequestStatus[]> = {
  pending: ["inprogress", "canceled"],
  inprogress: ["done", "canceled"],
  done: [],
  canceled: [],
};
