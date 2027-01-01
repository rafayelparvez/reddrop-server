import { ObjectId, type Filter } from "mongodb";
import { getDB } from "../../config/database.js";
import { COLLECTIONS, type RequestStatus } from "../../shared/constants/index.js";
import type { PaginatedData } from "../../shared/types/index.js";
import { buildPaginationMeta, type PaginationOptions } from "../../shared/utils/pagination.js";
import type {
  DonationDocument,
  DonationEditableFields,
  DonationPublic,
} from "./donation.types.js";

// Explicit allow-list for unauthenticated listing — no contact details or private fields.
const PUBLIC_PROJECTION = {
  _id: 1,
  bloodGroup: 1,
  recipientDistrict: 1,
  recipientUpazila: 1,
  hospitalName: 1,
  donationDate: 1,
  donationTime: 1,
  donationStatus: 1,
  createdAt: 1,
  updatedAt: 1,
} as const;

function fullCollection() {
  return getDB().collection<DonationDocument>(COLLECTIONS.DONATION_REQUESTS);
}

function publicCollection() {
  return getDB().collection<DonationPublic>(COLLECTIONS.DONATION_REQUESTS);
}

export async function findById(id: ObjectId): Promise<DonationDocument | null> {
  return fullCollection().findOne({ _id: id });
}

export async function insertDonation(document: DonationDocument): Promise<DonationDocument> {
  await fullCollection().insertOne(document);
  return document;
}

export async function listPublic(
  filter: Filter<DonationPublic>,
  options: PaginationOptions,
): Promise<PaginatedData<DonationPublic>> {
  const [items, total] = await Promise.all([
    publicCollection()
      .find(filter, { projection: PUBLIC_PROJECTION })
      .sort({ createdAt: -1 })
      .skip(options.skip)
      .limit(options.limit)
      .toArray(),
    fullCollection().countDocuments(filter),
  ]);

  return { items, pagination: buildPaginationMeta(total, options.page, options.limit) };
}

export async function listFull(
  filter: Filter<DonationDocument>,
  options: PaginationOptions,
): Promise<PaginatedData<DonationDocument>> {
  const [items, total] = await Promise.all([
    fullCollection().find(filter).sort({ createdAt: -1 }).skip(options.skip).limit(options.limit).toArray(),
    fullCollection().countDocuments(filter),
  ]);

  return { items, pagination: buildPaginationMeta(total, options.page, options.limit) };
}

/** Atomic: only the requester can edit, and only while the request is still pending. */
export async function updateOwnPending(
  id: ObjectId,
  requesterId: ObjectId,
  patch: DonationEditableFields,
): Promise<DonationDocument | null> {
  return fullCollection().findOneAndUpdate(
    { _id: id, requesterId, donationStatus: "pending" },
    { $set: { ...patch, updatedAt: new Date() } },
    { returnDocument: "after" },
  );
}

export async function updateAny(
  id: ObjectId,
  patch: DonationEditableFields,
): Promise<DonationDocument | null> {
  return fullCollection().findOneAndUpdate(
    { _id: id },
    { $set: { ...patch, updatedAt: new Date() } },
    { returnDocument: "after" },
  );
}

export async function deleteOwnPending(id: ObjectId, requesterId: ObjectId): Promise<boolean> {
  const result = await fullCollection().deleteOne({
    _id: id,
    requesterId,
    donationStatus: "pending",
  });
  return result.deletedCount === 1;
}

export async function deleteAny(id: ObjectId): Promise<boolean> {
  const result = await fullCollection().deleteOne({ _id: id });
  return result.deletedCount === 1;
}

/** Atomic single-donor acceptance: only one donor can claim a pending, unaccepted request. */
export async function acceptAtomically(
  id: ObjectId,
  donor: { _id: ObjectId; name: string; email: string },
): Promise<DonationDocument | null> {
  return fullCollection().findOneAndUpdate(
    {
      _id: id,
      donationStatus: "pending",
      donorId: { $exists: false },
      requesterId: { $ne: donor._id },
    },
    {
      $set: {
        donationStatus: "inprogress",
        donorId: donor._id,
        donorName: donor.name,
        donorEmail: donor.email,
        updatedAt: new Date(),
      },
    },
    { returnDocument: "after" },
  );
}

/** Atomic conditional status transition guarded by the expected current status. */
export async function transitionStatusAtomically(
  id: ObjectId,
  from: RequestStatus,
  to: RequestStatus,
): Promise<DonationDocument | null> {
  return fullCollection().findOneAndUpdate(
    { _id: id, donationStatus: from },
    { $set: { donationStatus: to, updatedAt: new Date() } },
    { returnDocument: "after" },
  );
}
