import type { Filter } from "mongodb";
import { getDB } from "../../config/database.js";
import { COLLECTIONS } from "../../shared/constants/index.js";
import type { PaginatedData } from "../../shared/types/index.js";
import { buildPaginationMeta, type PaginationOptions } from "../../shared/utils/pagination.js";
import type { UserProfile } from "../user/user.types.js";
import type { DonorPublicProfile } from "./donor.types.js";

const DONOR_PROJECTION = {
  _id: 1,
  name: 1,
  avatar: 1,
  bloodGroup: 1,
  district: 1,
  upazila: 1,
} as const;

function toDonorPublic(user: UserProfile): DonorPublicProfile | null {
  if (!user.bloodGroup || !user.district || !user.upazila) return null;
  return {
    _id: user._id,
    name: user.name,
    avatar: user.avatar,
    bloodGroup: user.bloodGroup,
    district: user.district,
    upazila: user.upazila,
  };
}

export async function searchDonors(
  filter: Filter<UserProfile>,
  options: PaginationOptions,
): Promise<PaginatedData<DonorPublicProfile>> {
  const collection = getDB().collection<UserProfile>(COLLECTIONS.USERS);
  const [rows, total] = await Promise.all([
    collection
      .find(filter, { projection: DONOR_PROJECTION })
      .sort({ createdAt: -1 })
      .skip(options.skip)
      .limit(options.limit)
      .toArray(),
    collection.countDocuments(filter),
  ]);

  const items = rows
    .map(toDonorPublic)
    .filter((donor): donor is DonorPublicProfile => donor !== null);

  return { items, pagination: buildPaginationMeta(total, options.page, options.limit) };
}
