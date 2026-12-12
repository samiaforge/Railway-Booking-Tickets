import { ObjectId } from "mongodb";
import { bookingsCollection } from "../booking/booking.model.ts";
import { paymentsCollection } from "../payment/payment.model.ts";

type ChatUser = {
  id: string;
  roles: string[];
};

type ChatSelector = {
  bookingId?: string;
  bookingReference?: string;
};

export class ChatContextError extends Error {
  code: string;
  status: number;

  constructor(code: string, message: string, status = 400) {
    super(message);
    this.code = code;
    this.status = status;
  }
}

type SafeBookingSummary = {
  bookingStatus: string;
  paymentStatus: string;
  seatNumbers: number[];
  totalFare: string | null;
  passengerCount: number;
  confirmedAt: Date | null;
  createdAt: Date;
};

type SafePaymentSummary = {
  status: string;
  amount: string | null;
  createdAt: Date;
  updatedAt: Date;
};

type SafeChatContext =
  | {
      role: "passenger";
      latestBooking: SafeBookingSummary | null;
      note: string;
    }
  | {
      role: "admin" | "operator";
      booking: SafeBookingSummary;
      latestPayment: SafePaymentSummary | null;
      note: string;
    };

export type ChatDataContextResult = {
  context: SafeChatContext;
  sensitiveValues: string[];
};

function formatMoney(amountMinor: number | null | undefined, currency = "BDT") {
  if (typeof amountMinor !== "number" || !Number.isFinite(amountMinor)) return null;
  return `${currency} ${(amountMinor / 100).toFixed(2)}`;
}

function asTrimmedString(value: unknown) {
  return typeof value === "string" && value.trim() ? value.trim() : "";
}

function toSafeBookingSummary(booking: {
  bookingStatus: string;
  paymentStatus: string;
  seatNumbers: number[];
  totalFareMinor: number;
  fare: { amountMinor: number; currency: "BDT" };
  passengers: Array<unknown>;
  createdAt: Date;
  confirmedAt: Date | null;
}): SafeBookingSummary {
  return {
    bookingStatus: booking.bookingStatus,
    paymentStatus: booking.paymentStatus,
    seatNumbers: booking.seatNumbers,
    totalFare: formatMoney(booking.totalFareMinor, booking.fare?.currency),
    passengerCount: Array.isArray(booking.passengers) ? booking.passengers.length : 0,
    confirmedAt: booking.confirmedAt,
    createdAt: booking.createdAt,
  };
}

function toSafePaymentSummary(payment: {
  amount: { amountMinor: unknown; currency: string };
  currency: string;
  status: string;
  createdAt: Date;
  updatedAt: Date;
}): SafePaymentSummary {
  const rawAmountMinor = payment.amount?.amountMinor;
  const amountMinor =
    typeof rawAmountMinor === "number"
      ? rawAmountMinor
      : Number((rawAmountMinor as { toString?: () => string } | undefined)?.toString?.() ?? NaN);

  return {
    status: payment.status,
    amount: formatMoney(Number.isFinite(amountMinor) ? amountMinor : null, payment.amount?.currency ?? payment.currency),
    createdAt: payment.createdAt,
    updatedAt: payment.updatedAt,
  };
}

function collectSensitivePaymentValues(payment: {
  tranId?: unknown;
  validationId?: unknown;
  bankTranId?: unknown;
  sessionKey?: unknown;
  confirmationClaimToken?: unknown;
}): string[] {
  const values = [
    payment.tranId,
    payment.validationId,
    payment.bankTranId,
    payment.sessionKey,
    payment.confirmationClaimToken,
  ];

  const sensitiveValues: string[] = [];
  for (const value of values) {
    if (typeof value === "string") {
      const trimmed = value.trim();
      if (trimmed) sensitiveValues.push(trimmed);
      continue;
    }

    if (value && typeof value === "object" && "toString" in value && typeof value.toString === "function") {
      const text = value.toString().trim();
      // Avoid adding ObjectId default "[object Object]" or empty strings.
      if (text && text !== "[object Object]") {
        sensitiveValues.push(text);
      }
    }
  }

  return [...new Set(sensitiveValues)];
}

async function findBookingBySelector(selector: ChatSelector) {
  const bookingId = asTrimmedString(selector.bookingId);
  const bookingReference = asTrimmedString(selector.bookingReference);
  const lookup = bookingId || bookingReference;

  if (!lookup) {
    return null;
  }

  if (ObjectId.isValid(lookup)) {
    const byId = await bookingsCollection.findOne({ _id: new ObjectId(lookup) });
    if (byId) return byId;
  }

  return bookingsCollection.findOne({ bookingReference: lookup });
}

export async function buildChatDataContext(user: ChatUser, selector: ChatSelector = {}): Promise<ChatDataContextResult> {
  const isStaff = user.roles.some((role) => role === "admin" || role === "operator");

  if (isStaff) {
    const selectorValue = asTrimmedString(selector.bookingId) || asTrimmedString(selector.bookingReference);
    if (!selectorValue) {
      throw new ChatContextError(
        "BOOKING_SELECTOR_REQUIRED",
        "Provide a bookingId or bookingReference to view a passenger's latest payment information.",
        400,
      );
    }

    const booking = await findBookingBySelector(selector);
    if (!booking) {
      throw new ChatContextError("BOOKING_NOT_FOUND", "Booking not found.", 404);
    }

    const latestPayment = booking._id
      ? await paymentsCollection.find({ bookingId: booking._id }).sort({ createdAt: -1, updatedAt: -1 }).limit(1).next()
      : null;

    return {
      context: {
        role: user.roles.includes("admin") ? "admin" : "operator",
        booking: toSafeBookingSummary(booking as any),
        latestPayment: latestPayment ? toSafePaymentSummary(latestPayment as any) : null,
        note: "Staff can view the latest payment information for the specified booking.",
      },
      // Backend-only. Used for output redaction; never sent to Gemini, logged, or returned.
      sensitiveValues: latestPayment ? collectSensitivePaymentValues(latestPayment as any) : [],
    };
  }

  // Passenger: only their own booking information. Ignore client-supplied selectors.
  const latestBooking = await bookingsCollection
    .find({ userId: user.id })
    .sort({ createdAt: -1 })
    .limit(1)
    .next();

  return {
    context: {
      role: "passenger",
      latestBooking: latestBooking ? toSafeBookingSummary(latestBooking as any) : null,
      note: "Passenger can view only their own booking information.",
    },
    sensitiveValues: [],
  };
}
