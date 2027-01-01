import { ObjectId, type Filter } from "mongodb";
import type { AuthenticatedUser, PaginatedData } from "../../shared/types/index.js";
import {
  BadRequestError,
  ConflictError,
  ForbiddenError,
  NotFoundError,
  UnauthorizedError,
} from "../../shared/utils/app-error.js";
import type { PaginationOptions } from "../../shared/utils/pagination.js";
import * as userRepository from "../user/user.repository.js";
import * as donationRepository from "./donation.repository.js";
import {
  ALLOWED_DONATION_TRANSITIONS,
  type DonationDocument,
  type DonationEditableFields,
  type DonationPublic,
} from "./donation.types.js";
import {
  createDonationSchema,
  parseDonationListQuery,
  updateDonationSchema,
  updateDonationStatusSchema,
} from "./donation.validation.js";

function assertActive(actor: AuthenticatedUser): void {
  if (actor.status !== "active") throw new ForbiddenError("Account is not active");
}

function toPaginationOptions(query: { page: number; limit: number }): PaginationOptions {
  return { page: query.page, limit: query.limit, skip: (query.page - 1) * query.limit };
}

async function getContactSnapshot(actor: AuthenticatedUser) {
  const profile = await userRepository.findPublicById(actor._id);
  if (!profile) throw new UnauthorizedError("User profile not found");
  return { name: profile.name, email: profile.email };
}

function canView(actor: AuthenticatedUser, donation: DonationDocument): boolean {
  if (actor.role === "admin" || actor.role === "volunteer") return true;
  if (actor._id.equals(donation.requesterId)) return true;
  return donation.donorId ? actor._id.equals(donation.donorId) : false;
}

export async function createDonation(
  actor: AuthenticatedUser,
  body: unknown,
): Promise<DonationDocument> {
  assertActive(actor);
  const fields = createDonationSchema.parse(body);
  const requester = await getContactSnapshot(actor);
  const now = new Date();

  return donationRepository.insertDonation({
    _id: new ObjectId(),
    ...fields,
    requesterId: actor._id,
    requesterName: requester.name,
    requesterEmail: requester.email,
    donationStatus: "pending",
    createdAt: now,
    updatedAt: now,
  });
}

/** Public listing: strictly pending requests with a private-detail-free projection. */
export async function listPublicDonations(
  query: unknown,
): Promise<PaginatedData<DonationPublic>> {
  const parsed = parseDonationListQuery(query);
  const filter: Filter<DonationPublic> = { donationStatus: "pending" };
  if (parsed.bloodGroup) filter.bloodGroup = parsed.bloodGroup;
  if (parsed.recipientDistrict) filter.recipientDistrict = parsed.recipientDistrict;
  if (parsed.recipientUpazila) filter.recipientUpazila = parsed.recipientUpazila;

  return donationRepository.listPublic(filter, toPaginationOptions(parsed));
}

export async function getDonationForUser(
  actor: AuthenticatedUser,
  id: ObjectId,
): Promise<DonationDocument> {
  const donation = await donationRepository.findById(id);
  if (!donation) throw new NotFoundError("Donation request not found");
  if (!canView(actor, donation)) {
    throw new ForbiddenError("Not allowed to view this request");
  }
  return donation;
}

export async function listMyRequests(
  actor: AuthenticatedUser,
  query: unknown,
): Promise<PaginatedData<DonationDocument>> {
  const parsed = parseDonationListQuery(query);
  const filter: Filter<DonationDocument> = { requesterId: actor._id };
  if (parsed.status) filter.donationStatus = parsed.status;

  return donationRepository.listFull(filter, toPaginationOptions(parsed));
}

export async function updateDonation(
  actor: AuthenticatedUser,
  id: ObjectId,
  body: unknown,
): Promise<DonationDocument> {
  assertActive(actor);
  const patch: DonationEditableFields = updateDonationSchema.parse(body);
  const existing = await donationRepository.findById(id);
  if (!existing) throw new NotFoundError("Donation request not found");

  let updated: DonationDocument | null;
  if (actor.role === "admin") {
    updated = await donationRepository.updateAny(id, patch);
  } else if (actor._id.equals(existing.requesterId)) {
    updated = await donationRepository.updateOwnPending(id, actor._id, patch);
  } else {
    throw new ForbiddenError("Not allowed to update this request");
  }

  if (!updated) throw new ConflictError("Request is no longer editable");
  return updated;
}

export async function deleteDonation(actor: AuthenticatedUser, id: ObjectId): Promise<void> {
  assertActive(actor);
  const existing = await donationRepository.findById(id);
  if (!existing) throw new NotFoundError("Donation request not found");

  let deleted: boolean;
  if (actor.role === "admin") {
    deleted = await donationRepository.deleteAny(id);
  } else if (actor._id.equals(existing.requesterId)) {
    deleted = await donationRepository.deleteOwnPending(id, actor._id);
  } else {
    throw new ForbiddenError("Not allowed to delete this request");
  }

  if (!deleted) throw new ConflictError("Request is no longer deletable");
}

/** Donor claims a pending request; atomic update prevents multiple donors accepting. */
export async function acceptDonation(
  actor: AuthenticatedUser,
  id: ObjectId,
): Promise<DonationDocument> {
  assertActive(actor);
  const donor = await getContactSnapshot(actor);
  const accepted = await donationRepository.acceptAtomically(id, {
    _id: actor._id,
    name: donor.name,
    email: donor.email,
  });

  if (!accepted) {
    const existing = await donationRepository.findById(id);
    if (!existing) throw new NotFoundError("Donation request not found");
    if (existing.requesterId.equals(actor._id)) {
      throw new ForbiddenError("Cannot accept your own request");
    }
    throw new ConflictError("Request is no longer available for acceptance");
  }

  return accepted;
}

export async function updateDonationStatus(
  actor: AuthenticatedUser,
  id: ObjectId,
  body: unknown,
): Promise<DonationDocument> {
  assertActive(actor);
  const { status } = updateDonationStatusSchema.parse(body);
  const existing = await donationRepository.findById(id);
  if (!existing) throw new NotFoundError("Donation request not found");

  const current = existing.donationStatus;
  if (actor.role === "admin" || actor.role === "volunteer") {
    if (status === "inprogress") {
      throw new BadRequestError("A donor must accept the request to start it");
    }
    if (!ALLOWED_DONATION_TRANSITIONS[current].includes(status)) {
      throw new BadRequestError(`Cannot transition from ${current} to ${status}`);
    }
  } else if (actor._id.equals(existing.requesterId)) {
    // Requesters may only cancel their own request.
    if (status !== "canceled") {
      throw new ForbiddenError("Only volunteers or admins can advance request status");
    }
  } else {
    throw new ForbiddenError("Not allowed to update request status");
  }

  const updated = await donationRepository.transitionStatusAtomically(id, current, status);
  if (!updated) throw new ConflictError("Request status changed concurrently");
  return updated;
}
