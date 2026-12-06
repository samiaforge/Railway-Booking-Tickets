import { ObjectId, Long } from "mongodb";
import { db } from "../../config/db.ts";

export type PaymentProvider = "sslcommerz";
export type PaymentEnvironment = "sandbox";
export type Currency = "BDT";

export interface Money {
  amountMinor: Long | number;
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
  createdAt: Date;
  updatedAt: Date;
}

export type PaymentNotificationStatus = "processing" | "processed" | "ignored_late_success";

export interface PaymentNotification {
  _id: ObjectId;
  validationId: string;
  tranId: string;
  bookingId: ObjectId;
  holdId: ObjectId;
  rawStatus: string;
  status: PaymentNotificationStatus;
  amountMinor: number;
  claimToken: ObjectId;
  claimedAt: Date;
  leaseExpiresAt: Date;
  attempts: number;
  lastError: string | null;
  completedAt: Date | null;
  receivedAt: Date;
}

export const paymentsCollection = db.collection<Payment>("payments");
export const paymentNotificationsCollection =
  db.collection<PaymentNotification>("paymentNotifications");
