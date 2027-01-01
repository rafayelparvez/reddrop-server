import type { Filter } from "mongodb";
import { getDB } from "../../config/database.js";
import { COLLECTIONS, type FundingStatus } from "../../shared/constants/index.js";
import type { PaginatedData } from "../../shared/types/index.js";
import { buildPaginationMeta, type PaginationOptions } from "../../shared/utils/pagination.js";
import type { FundingDocument } from "./funding.types.js";

function collection() {
  return getDB().collection<FundingDocument>(COLLECTIONS.FUNDINGS);
}

export async function insertFunding(document: FundingDocument): Promise<FundingDocument> {
  await collection().insertOne(document);
  return document;
}

export async function findByTransactionId(transactionId: string): Promise<FundingDocument | null> {
  return collection().findOne({ transactionId });
}

export async function listFunding(
  filter: Filter<FundingDocument>,
  options: PaginationOptions,
): Promise<PaginatedData<FundingDocument>> {
  const [items, total] = await Promise.all([
    collection().find(filter).sort({ createdAt: -1 }).skip(options.skip).limit(options.limit).toArray(),
    collection().countDocuments(filter),
  ]);

  return { items, pagination: buildPaginationMeta(total, options.page, options.limit) };
}

/** Atomic: only a pending transaction can be finalized, preventing duplicate processing. */
export async function finalizeTransaction(
  transactionId: string,
  status: Exclude<FundingStatus, "pending">,
  providerReference?: string,
): Promise<FundingDocument | null> {
  const now = new Date();
  return collection().findOneAndUpdate(
    { transactionId, status: "pending" },
    {
      $set: {
        status,
        ...(providerReference ? { providerReference } : {}),
        verifiedAt: now,
        updatedAt: now,
      },
    },
    { returnDocument: "after" },
  );
}

export async function getSuccessfulTotal(): Promise<{ totalAmount: number; totalTransactions: number }> {
  const [result] = await collection()
    .aggregate<{ _id: null; totalAmount: number; totalTransactions: number }>([
      { $match: { status: "success" } },
      {
        $group: {
          _id: null,
          totalAmount: { $sum: "$amount" },
          totalTransactions: { $sum: 1 },
        },
      },
    ])
    .toArray();

  return {
    totalAmount: result?.totalAmount ?? 0,
    totalTransactions: result?.totalTransactions ?? 0,
  };
}
