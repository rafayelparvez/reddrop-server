import type { ObjectId } from "mongodb";
import type { BloodGroup } from "../../shared/constants/index.js";
import type { PaginatedData } from "../../shared/types/index.js";

/** Public donor directory entry — no email, role, status, authId, or Better Auth fields. */
export interface DonorPublicProfile {
  _id: ObjectId;
  name: string;
  avatar?: string;
  bloodGroup: BloodGroup;
  district: string;
  upazila: string;
}

export interface DonorSearchQuery {
  page: number;
  limit: number;
  bloodGroup?: BloodGroup;
  district?: string;
  upazila?: string;
}

export type DonorSearchResult = PaginatedData<DonorPublicProfile>;
