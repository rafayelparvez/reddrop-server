import { MongoClient, type Db } from "mongodb";
import { logger } from "../shared/utils/logger.js";
import { env } from "./env.js";

const client = new MongoClient(env.MONGODB_URI, {
  serverSelectionTimeoutMS: 5000,
});

let db: Db | undefined;

export async function connectDB(): Promise<Db> {
  await client.connect();
  db = client.db(); // URI-তে দেওয়া database name নেয়
  await db.command({ ping: 1 });
  logger.info(`MongoDB connected: ${db.databaseName}`);
  return db;
}

export function getDB(): Db {
  if (!db) throw new Error("Database is not connected");
  return db;
}

export async function closeDB(): Promise<void> {
  await client.close();
  db = undefined;
}