import type { Document, Filter, Sort, WithId } from "mongodb";
import { z } from "zod";
import { getDB } from "../../config/database.js";
import type { PaginatedData, PaginationMeta } from "../types/index.js";
import { BadRequestError } from "./app-error.js";

const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export interface PaginationOptions {
  page: number;
  limit: number;
  skip: number;
}

export function parsePagination(query: unknown): PaginationOptions {
  const result = paginationSchema.safeParse(query);
  if (!result.success) {
    throw new BadRequestError(
      "Invalid pagination parameters",
      result.error.issues.map((issue) => ({
        field: ["query", ...issue.path].join("."),
        message: issue.message,
      })),
    );
  }

  const { page, limit } = result.data;
  return { page, limit, skip: (page - 1) * limit };
}

export function buildPaginationMeta(
  total: number,
  page: number,
  limit: number,
): PaginationMeta {
  const totalPages = Math.ceil(total / limit);
  return {
    page,
    limit,
    total,
    totalPages,
    hasNextPage: page < totalPages,
    hasPrevPage: page > 1,
  };
}

export async function paginateCollection<T extends Document>(
  collectionName: string,
  filter: Filter<T> = {},
  options: PaginationOptions = { page: 1, limit: 20, skip: 0 },
  sort: Sort = { createdAt: -1 },
): Promise<PaginatedData<WithId<T>>> {
  const collection = getDB().collection<T>(collectionName);
  const [items, total] = await Promise.all([
    collection.find(filter).sort(sort).skip(options.skip).limit(options.limit).toArray(),
    collection.countDocuments(filter),
  ]);

  return {
    items,
    pagination: buildPaginationMeta(total, options.page, options.limit),
  };
}
