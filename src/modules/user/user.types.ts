import type { ObjectId } from "mongodb";
import type { BloodGroup, UserRole, UserStatus } from "../../shared/constants/index.js";
import type { BaseDocument, PaginatedData } from "../../shared/types/index.js";

/** Application profile stored in the `users` collection, linked to Better Auth via authId. */
export interface UserProfile extends BaseDocument {
  authId: string;
  name: string;
  email: string;
  avatar?: string;
  bloodGroup?: BloodGroup;
  district?: string;
  upazila?: string;
  role: UserRole;
  status: UserStatus;
}

/** Response shape — excludes authId and any Better Auth internals. */
export type UserPublicProfile = Omit<UserProfile, "authId">;

export type UpdateProfileInput = Partial<
  Pick<UserProfile, "name" | "avatar" | "bloodGroup" | "district" | "upazila">
>;

export interface CreateUserProfileInput {
  authId: string;
  name: string;
  email: string;
  avatar?: string;
  bloodGroup?: BloodGroup;
  district?: string;
  upazila?: string;
}

export interface ListUsersQuery {
  page: number;
  limit: number;
  status?: UserStatus;
}

export type ListUsersResult = PaginatedData<UserPublicProfile>;
