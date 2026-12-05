import { ObjectId } from "mongodb";
import { db } from "../../config/db.ts";

export type HoldStatus = "active" | "confirmed" | "expired" | "released";

export type BookingStatus =
  | "pending_payment"
  | "confirming"
  | "confirmed"
  | "failed"
  | "cancelled"
  | "expired";

export type BookingPaymentStatus =
  | "pending"
  | "succeeded"
  | "failed"
  | "cancelled"
  | "expired"
  | "succeeded_unfulfilled";

export type EmailStatus = "not_sent" | "sending" | "sent" | "failed";

export type ConfirmationPhase = "idle" | "confirming" | "post_booking" | "completed";

export type PassengerGender = "female" | "male" | "other";
export type PassengerIdType = "nid" | "birth_registration";

export interface BookingPassenger {
  seatNumber: number;
  name: string;
  age: number;
  gender: PassengerGender;
  idType: PassengerIdType | null;
  idLast4: string | null;
}

export interface HoldDocument {
  _id?: ObjectId;
  userId: string;
  tripId: ObjectId;
  seatNumbers: number[];
  bookingId: ObjectId;
  status: HoldStatus;
  expiresAt: Date;
  createdAt: Date;
  confirmationStartedAt: Date | null;
  confirmationClaimToken: ObjectId | null;
  confirmationLeaseExpiresAt: Date | null;
}

export interface BookingDocument {
  _id?: ObjectId;
  userId: string;
  tripId: ObjectId;
  holdId: ObjectId;
  bookingReference: string | null;
  contactEmail: string;
  contactPhone: string;
  passengers: BookingPassenger[];
  boardingStationId: ObjectId;
  destinationStationId: ObjectId;
  boardingStationName: string;
  destinationStationName: string;
  seatNumbers: number[];
  fare: {
    amountMinor: number;
    currency: "BDT";
  };
  totalFareMinor: number;
  totalPaidMinor: number | null;
  bookingStatus: BookingStatus;
  paymentStatus: BookingPaymentStatus;
  emailStatus: EmailStatus;
  exceptionFlag: boolean;
  checkedOutAt: Date | null;
  confirmedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
  confirmationPhase: ConfirmationPhase;
  confirmationClaimToken: ObjectId | null;
  confirmationStartedAt: Date | null;
  confirmationLeaseExpiresAt: Date | null;
  confirmationAttempts: number;
  confirmationCompletedAt: Date | null;
  emailClaimToken: ObjectId | null;
  emailClaimedAt: Date | null;
  emailLeaseExpiresAt: Date | null;
  emailAttemptCount: number;
  emailProviderMessageId: string | null;
  emailSentAt: Date | null;
  emailLastError: string | null;
}

export const holdsCollection = db.collection<HoldDocument>("holds");
export const bookingsCollection = db.collection<BookingDocument>("bookings");
