
import { ObjectId, Long } from "mongodb";
import { db } from "../../config/db.ts";



export type PaymentProvider = "sslcommerz";

export type PaymentEnvironment = "sandbox";
export type Currency = "BDT";


export interface Money {
  amountMinor: Long;
  currency: Currency;
}

export type PaymentStatus =
  | "pending"
  | "succeeded"
  | "failed"
  | "cancelled"
  | "expired"
  | "succeeded_unfulfilled";

export interface Payment {
  _id: ObjectId;
  bookingId: ObjectId;

  provider: PaymentProvider;
  environment: PaymentEnvironment;

  tranId: string;
  sessionKey: string | null;
  validationId: string | null;
  bankTranId: string | null;

  amount: Money;
  currency: "BDT";

  status: PaymentStatus;

  confirmationClaimToken: ObjectId | null;
  confirmationLeaseExpiresAt: Date | null;

  receivedAt: Date;
  createdAt: Date;
  updatedAt: Date;
}



export const paymentsCollection = db.collection<Payment>('payments')