import type { ObjectId } from "mongodb";
import type { FundingStatus } from "../../shared/constants/index.js";
import type { BaseDocument, PaginatedData } from "../../shared/types/index.js";

export const FUNDING_CURRENCY = "BDT" as const;

export interface FundingDocument extends BaseDocument {
  transactionId: string;
  userId: ObjectId;
  userEmail: string;
  amount: number;
  currency: string;
  status: FundingStatus;
  provider: string;
  providerReference?: string;
  verifiedAt?: Date;
}

export interface FundingTotal {
  totalAmount: number;
  totalTransactions: number;
  currency: string;
}

export interface FundingListQuery {
  page: number;
  limit: number;
  status?: FundingStatus;
}

export type FundingListResult = PaginatedData<FundingDocument>;
