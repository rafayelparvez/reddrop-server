import type { Db } from "mongodb";
import { COLLECTIONS } from "../shared/constants/index.js";

export async function createIndexes(db: Db): Promise<void> {
  const users = db.collection(COLLECTIONS.USERS);
  const requests = db.collection(COLLECTIONS.DONATION_REQUESTS);
  const fundings = db.collection(COLLECTIONS.FUNDINGS);

  await Promise.all([
    users.createIndex({ email: 1 }, { unique: true }),
    // Links application profiles to Better Auth user IDs (JWT sub); unique only for string values.
    users.createIndex(
      { authId: 1 },
      { unique: true, partialFilterExpression: { authId: { $type: "string" } } },
    ),
    users.createIndex({ bloodGroup: 1, district: 1, upazila: 1, status: 1 }),
    requests.createIndex({ requesterId: 1, createdAt: -1 }),
    requests.createIndex({ status: 1, donationDate: 1 }),
    requests.createIndex({ createdAt: -1 }),
    fundings.createIndex({ createdAt: -1 }),
    fundings.createIndex({ status: 1 }),
    // Guarantees a transaction can be processed only once.
    fundings.createIndex(
      { transactionId: 1 },
      { unique: true, partialFilterExpression: { transactionId: { $type: "string" } } },
    ),
  ]);
}