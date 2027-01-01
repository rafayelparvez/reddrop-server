export const API_PREFIX = "/api/v1";

export const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"] as const;
export const USER_ROLES = ["donor", "volunteer", "admin"] as const;
export const USER_STATUSES = ["active", "blocked"] as const;
export const REQUEST_STATUSES = ["pending", "inprogress", "done", "canceled"] as const;
export const FUNDING_STATUSES = ["pending", "success", "failed"] as const;

export type BloodGroup = (typeof BLOOD_GROUPS)[number];
export type UserRole = (typeof USER_ROLES)[number];
export type UserStatus = (typeof USER_STATUSES)[number];
export type RequestStatus = (typeof REQUEST_STATUSES)[number];
export type FundingStatus = (typeof FUNDING_STATUSES)[number];


export const COLLECTIONS = {
  USERS: "users",
  DONATION_REQUESTS: "donationRequests",
  FUNDINGS: "fundings",
} as const;