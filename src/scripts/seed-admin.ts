import { closeDB, connectDB, getDB } from "../config/database.js";
import { COLLECTIONS } from "../shared/constants/index.js";
import type { UserProfile } from "../modules/user/user.types.js";

// Better Auth's default MongoDB collection name for its own user records (read-only check).
const BETTER_AUTH_USER_COLLECTION = "user";
const targetEmail = process.argv[2] ?? process.env.ADMIN_EMAIL;

function normalizeEmail(value: string): string {
  return value.trim().toLowerCase();
}

async function seedAdmin(): Promise<void> {
  if (!targetEmail || !normalizeEmail(targetEmail)) {
    console.error("Usage: npm run seed:admin -- <email>  (or set ADMIN_EMAIL=<email>)");
    process.exitCode = 1;
    return;
  }

  const email = normalizeEmail(targetEmail);

  try {
    await connectDB();
    const db = getDB();

    const authUser = await db
      .collection(BETTER_AUTH_USER_COLLECTION)
      .findOne({ email }, { projection: { _id: 1 } });
    if (!authUser) {
      console.error(`No Better Auth user found for ${email}. Register through the frontend first.`);
      process.exitCode = 1;
      return;
    }

    const users = db.collection<UserProfile>(COLLECTIONS.USERS);
    const profile = await users.findOne({ email }, { projection: { _id: 1, role: 1 } });
    if (!profile) {
      console.error(`No application user profile found for ${email}. Provision the profile first.`);
      process.exitCode = 1;
      return;
    }

    if (profile.role === "admin") {
      console.log(`${email} is already an admin.`);
      return;
    }

    // Idempotent: only the role is modified; no auth record or password is created.
    await users.updateOne({ _id: profile._id }, { $set: { role: "admin" } });
    console.log(`Promoted ${email} to admin.`);
  } finally {
    await closeDB();
  }
}

seedAdmin().catch((error: unknown) => {
  console.error(
    `Admin seed failed: ${error instanceof Error ? error.message : "Unknown error"}`,
  );
  process.exitCode = 1;
});
