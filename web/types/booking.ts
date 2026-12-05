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

export type PassengerGender = "female" | "male" | "other";

export type PassengerIdType = "nid" | "birth_registration";

export type HoldPassenger = {
  seatNumber: number;
  name: string;
  age: number;
  gender: PassengerGender;
  idType: PassengerIdType | null;
  idLast4: string | null;
};

export type HoldRequest = {
  tripId: string;
  seatNumbers: number[];
  contactEmail: string;
  contactPhone: string;
  passengers: HoldPassenger[];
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

export type BookingDetail = {
  bookingId: string;
  bookingReference: string | null;
  bookingStatus: BookingStatus;
  paymentStatus: PaymentStatus;
  tripId: string;
  trainNumber: string;
  trainName: string;
  journeyDate: string;
  origin: {
    name: string;
    code: string;
  };
  destination: {
    name: string;
    code: string;
  };
  departureTime: string;
  arrivalTime: string;
  arrivalDayOffset: number;
  durationMinutes: number;
  contactEmail: string;
  contactPhone: string;
  passengers: HoldPassenger[];
  seatNumbers: number[];
  fare: {
    amountMinor: number;
    currency: "BDT";
  };
  totalFareMinor: number;
  expiresAt: string | null;
};

export type CheckoutSessionResponse = {
  gatewayUrl: string;
};
