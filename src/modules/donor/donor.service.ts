import type { Filter } from "mongodb";
import type { PaginationOptions } from "../../shared/utils/pagination.js";
import type { UserProfile } from "../user/user.types.js";
import * as donorRepository from "./donor.repository.js";
import type { DonorSearchResult } from "./donor.types.js";
import { parseDonorSearchQuery } from "./donor.validation.js";

export async function searchDonors(query: unknown): Promise<DonorSearchResult> {
  const parsed = parseDonorSearchQuery(query);
  const filter: Filter<UserProfile> = {
    role: "donor",
    status: "active",
    bloodGroup: { $exists: true },
    district: { $exists: true },
    upazila: { $exists: true },
  };
  if (parsed.bloodGroup) filter.bloodGroup = parsed.bloodGroup;
  if (parsed.district) filter.district = parsed.district;
  if (parsed.upazila) filter.upazila = parsed.upazila;

  const options: PaginationOptions = {
    page: parsed.page,
    limit: parsed.limit,
    skip: (parsed.page - 1) * parsed.limit,
  };

  return donorRepository.searchDonors(filter, options);
}
