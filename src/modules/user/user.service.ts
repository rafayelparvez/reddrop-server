import { MongoServerError, type ObjectId } from "mongodb";
import type { UserRole, UserStatus } from "../../shared/constants/index.js";
import type { AuthenticatedUser } from "../../shared/types/index.js";
import { ConflictError, ForbiddenError, NotFoundError } from "../../shared/utils/app-error.js";
import * as userRepository from "./user.repository.js";
import type {
  CreateUserProfileInput,
  ListUsersQuery,
  ListUsersResult,
  UserPublicProfile,
} from "./user.types.js";
import {
  createProfileSchema,
  updateProfileSchema,
  updateRoleSchema,
  updateStatusSchema,
} from "./user.validation.js";

export async function getMe(authId: string): Promise<UserPublicProfile> {
  const user = await userRepository.findPublicByAuthId(authId);
  if (!user) throw new NotFoundError("User profile not found");
  return user;
}

export async function updateMe(authId: string, body: unknown): Promise<UserPublicProfile> {
  const patch = updateProfileSchema.parse(body);
  const current = await userRepository.findPublicByAuthId(authId);
  if (!current) throw new NotFoundError("User profile not found");

  const updated = await userRepository.updateProfile(current._id, patch);
  if (!updated) throw new NotFoundError("User profile not found");
  return updated;
}

export async function listUsers(query: ListUsersQuery): Promise<ListUsersResult> {
  const filter = query.status ? { status: query.status } : {};
  return userRepository.listPublic(filter, {
    page: query.page,
    limit: query.limit,
    skip: (query.page - 1) * query.limit,
  });
}

export async function updateUserStatus(
  actor: AuthenticatedUser,
  targetId: ObjectId,
  body: unknown,
): Promise<UserPublicProfile> {
  const { status }: { status: UserStatus } = updateStatusSchema.parse(body);
  if (actor._id.equals(targetId)) {
    throw new ForbiddenError("Cannot change your own status");
  }

  const updated = await userRepository.updateStatus(targetId, status);
  if (!updated) throw new NotFoundError("User not found");
  return updated;
}

export async function updateUserRole(
  actor: AuthenticatedUser,
  targetId: ObjectId,
  body: unknown,
): Promise<UserPublicProfile> {
  const { role }: { role: UserRole } = updateRoleSchema.parse(body);
  if (actor._id.equals(targetId)) {
    throw new ForbiddenError("Cannot change your own role");
  }

  const updated = await userRepository.updateRole(targetId, role);
  if (!updated) throw new NotFoundError("User not found");
  return updated;
}

/** Profile provisioning for Better Auth users; defaults role and status. */
export async function createUserProfile(body: unknown): Promise<UserPublicProfile> {
  const input: CreateUserProfileInput = createProfileSchema.parse(body);
  try {
    return await userRepository.insertProfile({
      ...input,
      role: "donor",
      status: "active",
    });
  } catch (error) {
    if (error instanceof MongoServerError && error.code === 11000) {
      throw new ConflictError("Email already exists");
    }
    throw error;
  }
}
