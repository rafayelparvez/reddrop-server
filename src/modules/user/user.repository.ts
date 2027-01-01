import { ObjectId, type Filter } from "mongodb";
import { getDB } from "../../config/database.js";
import { COLLECTIONS, type UserRole, type UserStatus } from "../../shared/constants/index.js";
import type { PaginatedData } from "../../shared/types/index.js";
import { buildPaginationMeta, type PaginationOptions } from "../../shared/utils/pagination.js";
import type {
  CreateUserProfileInput,
  UpdateProfileInput,
  UserProfile,
  UserPublicProfile,
} from "./user.types.js";

// Explicit allow-list: never return authId or Better Auth internals from profile endpoints.
const PUBLIC_PROJECTION = {
  _id: 1,
  name: 1,
  email: 1,
  avatar: 1,
  bloodGroup: 1,
  district: 1,
  upazila: 1,
  role: 1,
  status: 1,
  createdAt: 1,
  updatedAt: 1,
} as const;

function publicCollection() {
  return getDB().collection<UserPublicProfile>(COLLECTIONS.USERS);
}

function toPublicProfile(user: UserProfile): UserPublicProfile {
  const { authId: _authId, ...publicProfile } = user;
  return publicProfile;
}

export async function findPublicByAuthId(authId: string): Promise<UserPublicProfile | null> {
  const user = await getDB()
    .collection<UserProfile>(COLLECTIONS.USERS)
    .findOne({ authId }, { projection: PUBLIC_PROJECTION });
  return user ? toPublicProfile(user) : null;
}

export async function findPublicById(id: ObjectId): Promise<UserPublicProfile | null> {
  return publicCollection().findOne({ _id: id }, { projection: PUBLIC_PROJECTION });
}

export async function listPublic(
  filter: Filter<UserPublicProfile>,
  options: PaginationOptions,
): Promise<PaginatedData<UserPublicProfile>> {
  const [items, total] = await Promise.all([
    publicCollection()
      .find(filter, { projection: PUBLIC_PROJECTION })
      .sort({ createdAt: -1 })
      .skip(options.skip)
      .limit(options.limit)
      .toArray(),
    getDB().collection<UserProfile>(COLLECTIONS.USERS).countDocuments(filter),
  ]);

  return {
    items,
    pagination: buildPaginationMeta(total, options.page, options.limit),
  };
}

export async function insertProfile(
  input: CreateUserProfileInput & { role: UserRole; status: UserStatus },
): Promise<UserPublicProfile> {
  const now = new Date();
  const document: UserProfile = { _id: new ObjectId(), ...input, createdAt: now, updatedAt: now };
  await getDB().collection<UserProfile>(COLLECTIONS.USERS).insertOne(document);
  return toPublicProfile(document);
}

export async function updateProfile(
  id: ObjectId,
  patch: UpdateProfileInput,
): Promise<UserPublicProfile | null> {
  return publicCollection().findOneAndUpdate(
    { _id: id },
    { $set: { ...patch, updatedAt: new Date() } },
    { projection: PUBLIC_PROJECTION, returnDocument: "after" },
  );
}

export async function updateStatus(
  id: ObjectId,
  status: UserStatus,
): Promise<UserPublicProfile | null> {
  return publicCollection().findOneAndUpdate(
    { _id: id },
    { $set: { status, updatedAt: new Date() } },
    { projection: PUBLIC_PROJECTION, returnDocument: "after" },
  );
}

export async function updateRole(
  id: ObjectId,
  role: UserRole,
): Promise<UserPublicProfile | null> {
  return publicCollection().findOneAndUpdate(
    { _id: id },
    { $set: { role, updatedAt: new Date() } },
    { projection: PUBLIC_PROJECTION, returnDocument: "after" },
  );
}
