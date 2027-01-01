import { randomUUID } from "node:crypto";
import type { ObjectId } from "mongodb";
import { ServiceUnavailableError } from "../../shared/utils/app-error.js";

export interface PaymentInitiationInput {
  transactionId: string;
  amount: number;
  currency: string;
  userId: ObjectId;
  email: string;
}

export interface PaymentVerificationResult {
  status: "success" | "failed";
  providerReference?: string;
}

export interface PaymentProvider {
  readonly name: string;
  initiate(input: PaymentInitiationInput): Promise<void>;
  /** Must verify with the provider's server-side API; never infer from a client redirect. */
  verify(transactionId: string): Promise<PaymentVerificationResult>;
}

/**
 * No payment gateway is integrated yet. A real provider adapter must be added
 * with credentials and server-side verification before payments can succeed.
 */
const unconfiguredProvider: PaymentProvider = {
  name: "unconfigured",
  async initiate() {
    throw new ServiceUnavailableError("Payment provider is not configured");
  },
  async verify() {
    throw new ServiceUnavailableError("Payment provider is not configured");
  },
};

export function getPaymentProvider(): PaymentProvider {
  return unconfiguredProvider;
}

export function generateTransactionId(): string {
  return `rd_${randomUUID()}`;
}
