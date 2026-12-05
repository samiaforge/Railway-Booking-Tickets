export type BookingStatus =
  | "pending_payment"
  | "confirming"
  | "confirmed"
  | "failed"
  | "cancelled"
  | "expired";

export type PaymentStatus =
  | "pending"
  | "succeeded"
  | "failed"
  | "cancelled"
  | "expired"
  | "succeeded_unfulfilled";

export type HoldRequest = {
  tripId: string;
  seatNumbers: number[];
  passengerInfo: {
    name: string;
    contactEmail: string;
    contactPhone: string;
    idLast4?: string;
  };
};

export type HoldResponse = {
  bookingId: string;
  holdId: string;
  seatNumbers: number[];
  fareBdt: number;
  bookingStatus: BookingStatus;
  paymentStatus: PaymentStatus;
  expiresAt: string;
};
