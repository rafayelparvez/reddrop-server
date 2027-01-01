import { ObjectId } from "mongodb";
import type { AuthenticatedUser } from "../../shared/types/index.js";
import {
  ConflictError,
  NotFoundError,
  UnauthorizedError,
} from "../../shared/utils/app-error.js";
import { getPaymentProvider, generateTransactionId } from "../../services/payment/payment.service.js";
import * as userRepository from "../user/user.repository.js";
import * as fundingRepository from "./funding.repository.js";
import {
  FUNDING_CURRENCY,
  type FundingDocument,
  type FundingListResult,
  type FundingTotal,
} from "./funding.types.js";
import {
  initiateFundingSchema,
  parseFundingListQuery,
  validateFundingSchema,
} from "./funding.validation.js";

export async function initiateFunding(
  actor: AuthenticatedUser,
  body: unknown,
): Promise<FundingDocument> {
  const { amount } = initiateFundingSchema.parse(body);
  const profile = await userRepository.findPublicById(actor._id);
  if (!profile) throw new UnauthorizedError("User profile not found");

  const provider = getPaymentProvider();
  const transactionId = generateTransactionId();
  await provider.initiate({
    transactionId,
    amount,
    currency: FUNDING_CURRENCY,
    userId: actor._id,
    email: profile.email,
  });

  const now = new Date();
  return fundingRepository.insertFunding({
    _id: new ObjectId(),
    transactionId,
    userId: actor._id,
    userEmail: profile.email,
    amount,
    currency: FUNDING_CURRENCY,
    status: "pending",
    provider: provider.name,
    createdAt: now,
    updatedAt: now,
  });
}

/** Server-side verification only; frontend redirect status is never accepted. */
export async function validateFunding(body: unknown): Promise<FundingDocument> {
  const { transactionId } = validateFundingSchema.parse(body);
  const provider = getPaymentProvider();
  const result = await provider.verify(transactionId);

  const updated = await fundingRepository.finalizeTransaction(
    transactionId,
    result.status,
    result.providerReference,
  );
  if (!updated) {
    const existing = await fundingRepository.findByTransactionId(transactionId);
    if (!existing) throw new NotFoundError("Funding transaction not found");
    throw new ConflictError("Transaction already processed");
  }
  return updated;
}

export async function listFunding(query: unknown): Promise<FundingListResult> {
  const parsed = parseFundingListQuery(query);
  const filter = parsed.status ? { status: parsed.status } : {};
  return fundingRepository.listFunding(filter, {
    page: parsed.page,
    limit: parsed.limit,
    skip: (parsed.page - 1) * parsed.limit,
  });
}

export async function getFundingTotal(): Promise<FundingTotal> {
  const { totalAmount, totalTransactions } = await fundingRepository.getSuccessfulTotal();
  return { totalAmount, totalTransactions, currency: FUNDING_CURRENCY };
}
