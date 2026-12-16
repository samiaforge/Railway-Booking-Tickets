import { randomBytes } from "node:crypto";
import { createRequire } from "node:module";
import { ObjectId } from "mongodb";
import { runLazyExpiry } from "../../lib/lazy-expiry.ts";
import {
  bookingsCollection,
  holdsCollection,
  type BookingDocument,
} from "../booking/booking.model.ts";
import { tripSeatCollection } from "../trip/trip.model.ts";
import { trainCollection } from "../train/train.model.ts";
import {
  paymentNotificationsCollection,
  paymentsCollection,
  type Payment,
  type PaymentNotification,
} from "./payment.model.ts";

type SslCommerzInitResponse = {
  GatewayPageURL?: string;
  sessionkey?: string;
  failedreason?: string;
};

type SslCommerzClient = {
  init: (data: Record<string, unknown>) => Promise<SslCommerzInitResponse>;
};

type SslCommerzPaymentConstructor = new (
  storeId: string,
  storePassword: string,
  live?: boolean,
) => SslCommerzClient;

const require = createRequire(import.meta.url);
const SSLCommerzPayment = require("sslcommerz-lts") as SslCommerzPaymentConstructor;

const CONFIRMATION_LEASE_MS = 5 * 60 * 1000;
const EMAIL_LEASE_MS = 60_000;
const EMAIL_MAX_ATTEMPTS = 3;

export type PaymentCompletionStatus =
  | "confirmed"
  | "duplicate"
  | "pending"
  | "failed"
  | "succeeded_unfulfilled";

export type PaymentCompletionResult = {
  status: PaymentCompletionStatus;
};

export class PaymentError extends Error {
  code: string;
  status: number;

  constructor(code: string, message: string, status = 400) {
    super(message);
    this.code = code;
    this.status = status;
  }
}

function getServerHostUrl() {
  const raw = process.env.SERVER_HOST_URL?.trim();
  if (!raw) {
    throw new PaymentError("PAYMENT_PROVIDER_ERROR", "Payment provider is not configured.", 502);
  }

  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    throw new PaymentError("PAYMENT_PROVIDER_ERROR", "Payment provider is not configured.", 502);
  }

  const hostname = url.hostname.toLowerCase();
  const isLocalHost = hostname === "localhost" || hostname === "127.0.0.1" || hostname === "::1";
  const isHttps = url.protocol === "https:";
  const isLocalHttp = url.protocol === "http:" && isLocalHost;

  if (!isHttps && !isLocalHttp) {
    throw new PaymentError("PAYMENT_PROVIDER_ERROR", "Payment provider is not configured.", 502);
  }

  url.hash = "";
  url.search = "";
  return url.toString().replace(/\/$/, "");
}

function getSslCommerzCredentials() {
  const storeId = process.env.SSLCOMMERZ_STORE_ID?.trim();
  const storePass = process.env.SSLCOMMERZ_STORE_PASS?.trim();

  if (!storeId || !storePass) {
    throw new PaymentError("PAYMENT_PROVIDER_ERROR", "Payment provider is not configured.", 502);
  }

  return { storeId, storePass };
}

function getSslCommerz() {
  const { storeId, storePass } = getSslCommerzCredentials();
  const isLiveRaw = process.env.SSLCOMMERZ_STORE_IS_LIVE?.trim().toLowerCase();

  // Sandbox-only mode: reject live configuration.
  if (isLiveRaw === "true") {
    throw new PaymentError("PAYMENT_PROVIDER_ERROR", "Payment provider is not configured.", 502);
  }
  if (isLiveRaw && isLiveRaw !== "false" && isLiveRaw !== "0") {
    throw new PaymentError("PAYMENT_PROVIDER_ERROR", "Payment provider is not configured.", 502);
  }

  return new SSLCommerzPayment(storeId, storePass, false);
}

function asString(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

function makeTranId() {
  const stamp = Date.now().toString(36).toUpperCase();
  const rand = randomBytes(4).toString("hex").toUpperCase();
  return `RWL${stamp}${rand}`;
}

function makeBookingReference() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = randomBytes(6);
  let ref = "RWL";
  for (let i = 0; i < 6; i += 1) {
    ref += chars[bytes[i] % chars.length];
  }
  return ref;
}

function toGatewayAmount(amountMinor: number) {
  if (!Number.isInteger(amountMinor) || amountMinor < 0) {
    throw new PaymentError("PAYMENT_PROVIDER_ERROR", "Invalid booking amount.", 500);
  }
  const whole = Math.floor(amountMinor / 100);
  const fraction = amountMinor % 100;
  return `${whole}.${String(fraction).padStart(2, "0")}`;
}

function parseGatewayAmountToMinor(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) {
    // Fallback for numeric JSON responses; convert through fixed decimal string.
    return parseGatewayAmountToMinor(value.toFixed(2));
  }
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  const match = /^(\d+)\.(\d{2})$/.exec(trimmed);
  if (!match) return null;
  const whole = Number(match[1]);
  const fraction = Number(match[2]);
  if (!Number.isSafeInteger(whole) || !Number.isSafeInteger(fraction)) return null;
  return whole * 100 + fraction;
}

function isLeaseActive(leaseExpiresAt: Date | null | undefined, now: Date) {
  return Boolean(leaseExpiresAt && leaseExpiresAt > now);
}

function isObjectId(value: unknown): value is ObjectId {
  return value instanceof ObjectId;
}

function getPrimaryPassengerName(booking: BookingDocument) {
  const sorted = [...booking.passengers].sort((a, b) => a.seatNumber - b.seatNumber);
  return sorted[0]?.name?.trim() || "Passenger";
}

async function getBookingOrThrow(bookingId: string) {
  if (!ObjectId.isValid(bookingId)) {
    throw new PaymentError("BOOKING_NOT_FOUND", "Booking not found.", 404);
  }
  const booking = await bookingsCollection.findOne({ _id: new ObjectId(bookingId) });
  if (!booking) {
    throw new PaymentError("BOOKING_NOT_FOUND", "Booking not found.", 404);
  }
  return booking as BookingDocument & { _id: ObjectId };
}

async function getOwnedPendingBooking(userId: string, bookingId: string) {
  const booking = await getBookingOrThrow(bookingId);
  if (booking.userId !== userId) {
    throw new PaymentError("NOT_OWNER", "Booking not found.", 404);
  }
  return booking;
}

function assertBookingPending(booking: BookingDocument & { _id: ObjectId }) {
  if (booking.bookingStatus !== "pending_payment") {
    throw new PaymentError("HOLD_EXPIRED", "This booking is no longer awaiting payment.", 409);
  }
}

async function getActiveHoldOrThrow(booking: BookingDocument & { _id: ObjectId }, now: Date) {
  const hold = await holdsCollection.findOne({ _id: booking.holdId, bookingId: booking._id });
  if (!hold || hold.status !== "active" || hold.expiresAt <= now) {
    throw new PaymentError("HOLD_EXPIRED", "The hold has expired.", 409);
  }
  if (isLeaseActive(hold.confirmationLeaseExpiresAt, now)) {
    // Active confirmation owns it; checkout should not proceed.
    throw new PaymentError("HOLD_EXPIRED", "This booking is currently being processed.", 409);
  }
  return hold;
}

const loadAllPayments = async () => {
  const cursor = paymentsCollection.find();
  return cursor.toArray();
};

const initPayment = async (userId: string, rawBookingId: unknown) => {
  const bookingId = asString(rawBookingId);
  if (!bookingId) {
    throw new PaymentError("VALIDATION_ERROR", "bookingId is required.", 400);
  }

  const now = new Date();
  await runLazyExpiry(now);

  const booking = await getOwnedPendingBooking(userId, bookingId);
  assertBookingPending(booking);
  await getActiveHoldOrThrow(booking, now);

  const amountMinor = booking.totalFareMinor;
  if (!Number.isInteger(amountMinor) || amountMinor <= 0) {
    throw new PaymentError("PAYMENT_PROVIDER_ERROR", "Booking amount is invalid.", 500);
  }

  const existing = await paymentsCollection.findOne({ bookingId: booking._id });
  if (existing && existing.status !== "pending") {
    throw new PaymentError("HOLD_EXPIRED", "This booking can no longer be paid.", 409);
  }
  if (existing && (existing.sessionKey || existing.tranId)) {
    throw new PaymentError("PAYMENT_SESSION_EXISTS", "A payment session has already been initiated for this booking.", 409);
  }

  const tranId = makeTranId();
  const serverHostUrl = getServerHostUrl();
  const bookingQuery = `?bookingId=${encodeURIComponent(String(booking._id))}`;

  const data = {
    total_amount: toGatewayAmount(amountMinor),
    currency: "BDT",
    tran_id: tranId,
    success_url: `${serverHostUrl}/api/v1/payments/success${bookingQuery}`,
    fail_url: `${serverHostUrl}/api/v1/payments/fail${bookingQuery}`,
    cancel_url: `${serverHostUrl}/api/v1/payments/cancel${bookingQuery}`,
    ipn_url: `${serverHostUrl}/api/v1/payments/ipn`,
    shipping_method: "NO",
    product_name: "Train ticket",
    product_category: "Ticket",
    product_profile: "general",
    cus_name: getPrimaryPassengerName(booking),
    cus_email: booking.contactEmail,
    cus_add1: "Bangladesh",
    cus_city: "Dhaka",
    cus_state: "Dhaka",
    cus_postcode: "1000",
    cus_country: "Bangladesh",
    cus_phone: booking.contactPhone,
    ship_name: getPrimaryPassengerName(booking),
    ship_add1: "Bangladesh",
    ship_city: "Dhaka",
    ship_state: "Dhaka",
    ship_postcode: "1000",
    ship_country: "Bangladesh",
    value_a: String(booking._id),
  };

  // Atomically claim pending payment record before creating gateway session.
  const claimedAt = new Date();
  let paymentId: ObjectId;
  if (existing) {
    const claimed = await paymentsCollection.updateOne(
      {
        _id: existing._id,
        bookingId: booking._id,
        status: "pending",
        tranId: existing.tranId,
        sessionKey: existing.sessionKey,
      },
      {
        $set: {
          tranId,
          sessionKey: null,
          amount: { amountMinor, currency: "BDT" },
          currency: "BDT",
          updatedAt: claimedAt,
        },
      },
    );
    if (claimed.modifiedCount !== 1) {
      throw new PaymentError("PAYMENT_SESSION_EXISTS", "A payment session is already in progress for this booking.", 409);
    }
    paymentId = existing._id;
  } else {
    paymentId = new ObjectId();
    try {
      await paymentsCollection.insertOne({
        _id: paymentId,
        bookingId: booking._id,
        provider: "sslcommerz",
        environment: "sandbox",
        tranId,
        sessionKey: null,
        validationId: null,
        bankTranId: null,
        amount: { amountMinor, currency: "BDT" },
        currency: "BDT",
        status: "pending",
        confirmationClaimToken: null,
        confirmationLeaseExpiresAt: null,
        createdAt: claimedAt,
        updatedAt: claimedAt,
      });
    } catch (error) {
      if ((error as { code?: number })?.code === 11000) {
        throw new PaymentError("PAYMENT_SESSION_EXISTS", "A payment session is already in progress for this booking.", 409);
      }
      throw error;
    }
  }

  let gatewayUrl = "";
  let sessionKey: string | null = null;
  let gatewayResponseReceived = false;
  try {
    const sslcz = getSslCommerz();
    const apiResponse = await sslcz.init(data);
    gatewayResponseReceived = true;
    gatewayUrl = asString(apiResponse?.GatewayPageURL);
    sessionKey = asString(apiResponse?.sessionkey) || null;
    if (!gatewayUrl) {
      throw new PaymentError("PAYMENT_PROVIDER_ERROR", asString(apiResponse?.failedreason) || "Could not start payment session.", 502);
    }
  } catch (error) {
    if (gatewayResponseReceived) {
      // Definite gateway failure: no usable session was issued.
      try {
        if (existing) {
          await paymentsCollection.updateOne(
            { _id: paymentId, bookingId: booking._id, status: "pending", tranId, sessionKey: null },
            { $set: { tranId: existing.tranId, sessionKey: existing.sessionKey, updatedAt: new Date() } },
          );
        } else {
          await paymentsCollection.deleteOne({
            _id: paymentId,
            bookingId: booking._id,
            status: "pending",
            tranId,
            sessionKey: null,
          });
        }
      } catch {
        // Keep original error; claim remains protected by conditional state.
      }
    }
    if (error instanceof PaymentError) throw error;
    const detail = error instanceof Error ? error.message : String(error);
    console.error("SSLCommerz init failed", { bookingId: String(booking._id), detail });
    throw new PaymentError("PAYMENT_PROVIDER_ERROR", "Could not start payment session.", 502);
  }

  const sessionSaved = await paymentsCollection.updateOne(
    { _id: paymentId, bookingId: booking._id, status: "pending", tranId, sessionKey: null },
    { $set: { sessionKey, updatedAt: new Date() } },
  );
  if (sessionSaved.modifiedCount !== 1) {
    throw new PaymentError("PAYMENT_SESSION_EXISTS", "Payment session could not be safely recorded.", 409);
  }

  const checkedOut = await bookingsCollection.updateOne(
    { _id: booking._id, userId, bookingStatus: "pending_payment", holdId: booking.holdId },
    { $set: { checkedOutAt: now, updatedAt: now } },
  );
  if (checkedOut.matchedCount !== 1) {
    throw new PaymentError("HOLD_EXPIRED", "This booking is no longer awaiting payment.", 409);
  }

  return { gatewayUrl };
};

async function validateWithSslCommerz(valId: string) {
  const { storeId, storePass } = getSslCommerzCredentials();

  const url = new URL("https://sandbox.sslcommerz.com/validator/api/validationserverAPI.php");
  url.searchParams.set("val_id", valId);
  url.searchParams.set("store_id", storeId);
  url.searchParams.set("store_passwd", storePass);
  url.searchParams.set("format", "json");

  const response = await fetch(url);
  if (!response.ok) {
    throw new PaymentError("PAYMENT_PROVIDER_ERROR", "Payment validation request failed.", 502);
  }

  return (await response.json()) as Record<string, unknown>;
}

async function finalizeNotification(notificationId: ObjectId, claimToken: ObjectId, status: "processed" | "ignored_late_success", now: Date): Promise<boolean> {
  const finalized = await paymentNotificationsCollection.updateOne(
    {
      _id: notificationId,
      status: "processing",
      claimToken,
      leaseExpiresAt: { $gt: now },
    },
    {
      $set: {
        status,
        completedAt: now,
        lastError: null,
      },
    },
  );

  if (finalized.modifiedCount === 1) {
    return true;
  }

  const existing = await paymentNotificationsCollection.findOne({ _id: notificationId, claimToken });
  return existing?.status === status;
}

async function markLateSuccess(params: {
  booking: BookingDocument & { _id: ObjectId };
  payment: Payment & { _id: ObjectId };
  notificationId: ObjectId;
  notificationClaimToken: ObjectId;
  valId: string;
  bankTranId: string | null;
  amountMinor: number;
  now: Date;
}): Promise<PaymentCompletionResult> {
  const { booking, payment, notificationId, notificationClaimToken, valId, bankTranId, amountMinor, now } = params;
  const claim = new ObjectId();

  // Acquire or reuse payment ownership for late success.
  if (payment.status === "pending" || payment.status === "failed" || payment.status === "cancelled" || payment.status === "expired") {
    const owned = await paymentsCollection.updateOne(
      {
        _id: payment._id,
        bookingId: booking._id,
        tranId: payment.tranId,
        status: { $in: ["pending", "failed", "cancelled", "expired"] },
        $or: [
          { confirmationClaimToken: null, confirmationLeaseExpiresAt: null },
          { confirmationLeaseExpiresAt: { $lte: now } },
        ],
      },
      {
        $set: {
          confirmationClaimToken: claim,
          confirmationLeaseExpiresAt: new Date(now.getTime() + CONFIRMATION_LEASE_MS),
          updatedAt: now,
        },
      },
    );

    if (owned.modifiedCount !== 1) {
      const fresh = await paymentsCollection.findOne({ _id: payment._id });
      if (!fresh || fresh.status !== "succeeded_unfulfilled") {
        return { status: "pending" };
      }
    } else {
      const marked = await paymentsCollection.updateOne(
        {
          _id: payment._id,
          bookingId: booking._id,
          tranId: payment.tranId,
          status: { $in: ["pending", "failed", "cancelled", "expired"] },
          confirmationClaimToken: claim,
          confirmationLeaseExpiresAt: { $gt: now },
        },
        {
          $set: {
            status: "succeeded_unfulfilled",
            validationId: valId,
            bankTranId,
            confirmationClaimToken: null,
            confirmationLeaseExpiresAt: null,
            updatedAt: now,
          },
        },
      );
      if (marked.modifiedCount !== 1) {
        const fresh = await paymentsCollection.findOne({ _id: payment._id, bookingId: booking._id, tranId: payment.tranId });
        if (fresh?.status !== "succeeded_unfulfilled") {
          return { status: "pending" };
        }
      }
    }
  } else if (payment.status === "succeeded_unfulfilled") {
    // continue
  } else {
    // succeeded/other - nothing to mark as late success
    return { status: "duplicate" };
  }

  await bookingsCollection.updateOne(
    {
      _id: booking._id,
      holdId: booking.holdId,
      bookingStatus: { $in: ["failed", "cancelled", "expired"] },
    },
    {
      $set: {
        exceptionFlag: true,
        paymentStatus: "succeeded_unfulfilled",
        updatedAt: now,
      },
    },
  );

  // ensure amount was considered (for clarity)
  void amountMinor;

  const finalPayment = await paymentsCollection.findOne({ _id: payment._id, bookingId: booking._id, tranId: payment.tranId });
  if (finalPayment?.status !== "succeeded_unfulfilled") {
    return { status: "pending" };
  }

  const finalized = await finalizeNotification(notificationId, notificationClaimToken, "ignored_late_success", now);
  if (!finalized) {
    return { status: "pending" };
  }

  return { status: "succeeded_unfulfilled" };
}

async function confirmBookingFromPayment(params: {
  booking: BookingDocument & { _id: ObjectId };
  payment: Payment & { _id: ObjectId };
  notificationId: ObjectId;
  notificationClaimToken: ObjectId;
  valId: string;
  bankTranId: string | null;
  amountMinor: number;
  now: Date;
}): Promise<PaymentCompletionResult> {
  const { booking, payment, notificationId, notificationClaimToken, valId, bankTranId, amountMinor, now } = params;
  const claim = new ObjectId();
  const lease = new Date(now.getTime() + CONFIRMATION_LEASE_MS);

  // Acquire booking confirmation ownership.
  let bookingOwned = false;
  if (booking.bookingStatus === "pending_payment") {
    const r = await bookingsCollection.updateOne(
      { _id: booking._id, holdId: booking.holdId, bookingStatus: "pending_payment" },
      {
        $set: {
          bookingStatus: "confirming",
          confirmationPhase: "confirming",
          confirmationClaimToken: claim,
          confirmationStartedAt: now,
          confirmationLeaseExpiresAt: lease,
          updatedAt: now,
        },
        $inc: { confirmationAttempts: 1 },
      },
    );
    bookingOwned = r.modifiedCount === 1;
  } else if (booking.bookingStatus === "confirming") {
    const r = await bookingsCollection.updateOne(
      {
        _id: booking._id,
        holdId: booking.holdId,
        bookingStatus: "confirming",
        confirmationPhase: "confirming",
        $or: [
          { confirmationLeaseExpiresAt: { $lte: now } },
          { confirmationClaimToken: booking.confirmationClaimToken },
        ],
      },
      {
        $set: {
          confirmationClaimToken: claim,
          confirmationLeaseExpiresAt: lease,
          confirmationStartedAt: now,
          updatedAt: now,
        },
        $inc: { confirmationAttempts: 1 },
      },
    );
    bookingOwned = r.modifiedCount === 1;
  } else if (booking.bookingStatus === "confirmed") {
    // Crash continuation path: reclaim only if expired/no active other owner.
    if (!booking.confirmationClaimToken && !booking.confirmationLeaseExpiresAt && booking.confirmationPhase === "completed") {
      const confirmedPayment = await paymentsCollection.findOne({ _id: payment._id, bookingId: booking._id, tranId: payment.tranId });
      if (confirmedPayment?.status === "succeeded") {
        const finalized = await finalizeNotification(notificationId, notificationClaimToken, "processed", now);
        if (!finalized) {
          return { status: "pending" };
        }
        return { status: "duplicate" };
      }
      return { status: "pending" };
    }
    const r = await bookingsCollection.updateOne(
      {
        _id: booking._id,
        holdId: booking.holdId,
        bookingStatus: "confirmed",
        confirmationPhase: { $in: ["post_booking", "completed"] },
        $or: [
          { confirmationLeaseExpiresAt: { $lte: now } },
          { confirmationClaimToken: booking.confirmationClaimToken },
        ],
      },
      {
        $set: {
          confirmationClaimToken: claim,
          confirmationLeaseExpiresAt: lease,
          updatedAt: now,
        },
        $inc: { confirmationAttempts: 1 },
      },
    );
    bookingOwned = r.modifiedCount === 1;
  }

  if (!bookingOwned) {
    return { status: "pending" };
  }

  // Protect hold (active/unprotected or expired lease).
  const hold = await holdsCollection.findOne({ _id: booking.holdId, bookingId: booking._id });
  if (!hold) return { status: "failed" };

  if (hold.status === "active") {
    const holdProtected = await holdsCollection.updateOne(
      {
        _id: hold._id,
        bookingId: booking._id,
        status: "active",
        $or: [
          { confirmationClaimToken: null, confirmationLeaseExpiresAt: null, expiresAt: { $gt: now } },
          { confirmationLeaseExpiresAt: { $lte: now } },
          { confirmationClaimToken: hold.confirmationClaimToken },
        ],
      },
      {
        $set: {
          confirmationStartedAt: now,
          confirmationClaimToken: claim,
          confirmationLeaseExpiresAt: lease,
        },
      },
    );
    if (holdProtected.modifiedCount !== 1) {
      const freshHold = await holdsCollection.findOne({ _id: hold._id, bookingId: booking._id });
      const ownedByUs = freshHold?.status === "active" && freshHold.confirmationClaimToken?.equals?.(claim);
      const alreadyConfirmed = freshHold?.status === "confirmed";
      if (!ownedByUs && !alreadyConfirmed) {
        return { status: "pending" };
      }
    }
  } else if (hold.status !== "confirmed") {
    return { status: "failed" };
  }

  // Protect payment.
  if (payment.status === "pending") {
    const paymentProtected = await paymentsCollection.updateOne(
      {
        _id: payment._id,
        bookingId: booking._id,
        tranId: payment.tranId,
        status: "pending",
        $or: [
          { confirmationClaimToken: null, confirmationLeaseExpiresAt: null },
          { confirmationLeaseExpiresAt: { $lte: now } },
          { confirmationClaimToken: payment.confirmationClaimToken },
        ],
      },
      {
        $set: {
          confirmationClaimToken: claim,
          confirmationLeaseExpiresAt: lease,
          updatedAt: now,
        },
      },
    );
    if (paymentProtected.modifiedCount !== 1) {
      const freshPayment = await paymentsCollection.findOne({ _id: payment._id, bookingId: booking._id, tranId: payment.tranId });
      const ownedByUs = freshPayment?.status === "pending" && freshPayment.confirmationClaimToken?.equals?.(claim);
      const alreadySucceeded = freshPayment?.status === "succeeded";
      if (!ownedByUs && !alreadySucceeded) {
        return { status: "pending" };
      }
    }
  } else if (payment.status !== "succeeded") {
    return { status: "pending" };
  }

  // Convert seats.
  await tripSeatCollection.updateMany(
    {
      tripId: booking.tripId,
      seatNumber: { $in: booking.seatNumbers },
      status: "held",
      holdId: booking.holdId,
    },
    {
      $set: {
        status: "booked",
        holdId: null,
        bookingId: booking._id,
        holdExpiresAt: null,
        updatedAt: now,
      },
    },
  );

  // Verify all seats are booked for this booking.
  const bookedCount = await tripSeatCollection.countDocuments({
    tripId: booking.tripId,
    seatNumber: { $in: booking.seatNumbers },
    status: "booked",
    bookingId: booking._id,
  });
  if (bookedCount !== booking.seatNumbers.length) {
    return { status: "pending" }; // leave for retry/recovery; do not finalize notification
  }

  // Confirm booking (idempotent reference generation).
  let bookingReference = booking.bookingReference;
  if (!bookingReference) {
    for (let i = 0; i < 5; i += 1) {
      bookingReference = makeBookingReference();
      const refTaken = await bookingsCollection.findOne({
        _id: { $ne: booking._id },
        bookingReference,
      });
      if (!refTaken) break;
      bookingReference = null;
    }
  }

  const bookingConfirmed = await bookingsCollection.updateOne(
    {
      _id: booking._id,
      holdId: booking.holdId,
      bookingStatus: { $in: ["confirming", "confirmed"] },
      confirmationClaimToken: claim,
      confirmationLeaseExpiresAt: { $gt: now },
    },
    {
      $set: {
        bookingStatus: "confirmed",
        confirmationPhase: "post_booking",
        paymentStatus: "succeeded",
        bookingReference: bookingReference ?? booking.bookingReference ?? makeBookingReference(),
        totalPaidMinor: amountMinor,
        confirmedAt: booking.confirmedAt ?? now,
        updatedAt: now,
      },
    },
  );
  if (bookingConfirmed.modifiedCount !== 1) {
    const freshBooking = await bookingsCollection.findOne({ _id: booking._id, holdId: booking.holdId });
    const ownedConfirmed =
      freshBooking?.bookingStatus === "confirmed" &&
      (freshBooking.confirmationClaimToken?.equals?.(claim) ?? false);
    if (!ownedConfirmed) {
      return { status: "pending" };
    }
  }

  // Confirm hold.
  const holdConfirmed = await holdsCollection.updateOne(
    {
      _id: booking.holdId,
      bookingId: booking._id,
      confirmationClaimToken: claim,
      confirmationLeaseExpiresAt: { $gt: now },
    },
    {
      $set: { status: "confirmed" },
    },
  );
  if (holdConfirmed.modifiedCount !== 1) {
    const freshHold = await holdsCollection.findOne({ _id: booking.holdId, bookingId: booking._id });
    if (freshHold?.status !== "confirmed") {
      return { status: "pending" };
    }
  }

  // Mark payment succeeded.
  const freshPayment = await paymentsCollection.findOne({ _id: payment._id, bookingId: booking._id, tranId: payment.tranId });
  if (!freshPayment) {
    return { status: "pending" };
  }
  if (freshPayment.status !== "succeeded") {
    const paymentSucceeded = await paymentsCollection.updateOne(
      {
        _id: payment._id,
        bookingId: booking._id,
        tranId: payment.tranId,
        status: "pending",
        confirmationClaimToken: claim,
        confirmationLeaseExpiresAt: { $gt: now },
      },
      {
        $set: {
          status: "succeeded",
          validationId: valId,
          bankTranId,
          updatedAt: now,
        },
      },
    );
    if (paymentSucceeded.modifiedCount !== 1) {
      const freshAfter = await paymentsCollection.findOne({ _id: payment._id, bookingId: booking._id, tranId: payment.tranId });
      if (freshAfter?.status !== "succeeded") {
        return { status: "pending" };
      }
    }
  }

  // Verify final state from DB before reporting success.
  const finalBooking = await bookingsCollection.findOne({ _id: booking._id, holdId: booking.holdId });
  const finalPayment = await paymentsCollection.findOne({ _id: payment._id, bookingId: booking._id, tranId: payment.tranId });
  const finalBookedCount = await tripSeatCollection.countDocuments({
    tripId: booking.tripId,
    seatNumber: { $in: booking.seatNumbers },
    status: "booked",
    bookingId: booking._id,
  });

  const bookingConfirmedState = finalBooking?.bookingStatus === "confirmed";
  const paymentSucceededState = finalPayment?.status === "succeeded";
  const seatsConfirmedState = finalBookedCount === booking.seatNumbers.length;

  if (!bookingConfirmedState || !paymentSucceededState || !seatsConfirmedState) {
    return { status: "pending" };
  }

  // Cleanup ownership (best-effort, conditional).
  await bookingsCollection.updateOne(
    { _id: booking._id, bookingStatus: "confirmed", confirmationClaimToken: claim, confirmationLeaseExpiresAt: { $gt: now } },
    {
      $set: {
        confirmationPhase: "completed",
        confirmationCompletedAt: now,
        confirmationClaimToken: null,
        confirmationLeaseExpiresAt: null,
        updatedAt: now,
      },
    },
  );
  await holdsCollection.updateOne(
    { _id: booking.holdId, status: "confirmed", confirmationClaimToken: claim, confirmationLeaseExpiresAt: { $gt: now } },
    { $set: { confirmationClaimToken: null, confirmationLeaseExpiresAt: null } },
  );
  await paymentsCollection.updateOne(
    { _id: payment._id, status: "succeeded", confirmationClaimToken: claim, confirmationLeaseExpiresAt: { $gt: now } },
    { $set: { confirmationClaimToken: null, confirmationLeaseExpiresAt: null, updatedAt: now } },
  );

  const finalized = await finalizeNotification(notificationId, notificationClaimToken, "processed", now);
  if (!finalized) {
    return { status: "pending" };
  }

  return { status: "confirmed" };
}

const completePayment = async (body: unknown): Promise<PaymentCompletionResult> => {
  const payload = (body && typeof body === "object" ? body : {}) as Record<string, unknown>;
  const tranId = asString(payload.tran_id);
  const valId = asString(payload.val_id);
  const status = asString(payload.status).toUpperCase();

  if (!tranId || !valId) {
    return { status: "failed" };
  }

  const now = new Date();

  // Dedupe by validationId
  let reclaimedNotification: (PaymentNotification & { _id: ObjectId }) | null = null;
  const existingNotification = await paymentNotificationsCollection.findOne({ validationId: valId });
  if (existingNotification) {
    if (tranId !== existingNotification.tranId) {
      return { status: "failed" };
    }

    if (existingNotification.status === "processed") {
      const existingPayment = await paymentsCollection.findOne({ tranId: existingNotification.tranId });
      const existingBooking = existingPayment ? await bookingsCollection.findOne({ _id: existingPayment.bookingId }) : null;
      if (existingBooking?.bookingStatus === "confirmed" && existingPayment?.status === "succeeded") {
        return { status: "duplicate" };
      }
      if (existingPayment?.status === "succeeded_unfulfilled") {
        return { status: "succeeded_unfulfilled" };
      }
      return { status: "pending" };
    }

    if (existingNotification.status === "ignored_late_success") {
      const existingPayment = await paymentsCollection.findOne({ tranId: existingNotification.tranId });
      if (existingPayment?.status === "succeeded_unfulfilled") {
        return { status: "succeeded_unfulfilled" };
      }
      return { status: "pending" };
    }

    if (isLeaseActive(existingNotification.leaseExpiresAt, now)) {
      return { status: "pending" };
    }

    // reclaim expired processing lease
    const reclaimToken = new ObjectId();
    const reclaimed = await paymentNotificationsCollection.updateOne(
      {
        _id: existingNotification._id,
        validationId: valId,
        status: "processing",
        claimToken: existingNotification.claimToken,
        leaseExpiresAt: { $lte: now },
      },
      {
        $set: {
          claimToken: reclaimToken,
          claimedAt: now,
          leaseExpiresAt: new Date(now.getTime() + CONFIRMATION_LEASE_MS),
        },
        $inc: { attempts: 1 },
      },
    );
    if (reclaimed.modifiedCount !== 1) {
      return { status: "pending" };
    }
    const reloaded = await paymentNotificationsCollection.findOne({
      _id: existingNotification._id,
      validationId: valId,
      status: "processing",
      claimToken: reclaimToken,
    });
    if (!reloaded) {
      return { status: "pending" };
    }
    reclaimedNotification = reloaded as PaymentNotification & { _id: ObjectId };
  }

  // Validate with SSLCommerz Order Validation API.
  const validation = await validateWithSslCommerz(valId);
  const validatedStatus = asString(validation.status).toUpperCase();
  const valid = validatedStatus === "VALID" || validatedStatus === "VALIDATED";

  const validatedTranId = asString(validation.tran_id);
  const validatedValId = asString(validation.val_id);
  const validatedCurrency = asString(validation.currency).toUpperCase();
  const validatedAmountMinor = parseGatewayAmountToMinor(validation.amount ?? validation.currency_amount);
  const valueA = asString(validation.value_a);

  if (!valid) {
    return { status: "failed" };
  }
  if (!validatedValId || validatedValId !== valId) {
    return { status: "failed" };
  }
  if (!validatedTranId || validatedTranId !== tranId) {
    return { status: "failed" };
  }
  if (validatedCurrency !== "BDT" || validatedAmountMinor === null) {
    return { status: "failed" };
  }

  const payment = await paymentsCollection.findOne({ tranId: validatedTranId });
  if (!payment) {
    return { status: "failed" };
  }

  const booking = await bookingsCollection.findOne({ _id: payment.bookingId });
  if (!booking) {
    return { status: "failed" };
  }

  if (valueA && valueA !== String(booking._id)) {
    return { status: "failed" };
  }
  const storedAmountMinor =
    typeof payment.amount.amountMinor === "number"
      ? payment.amount.amountMinor
      : Number(payment.amount.amountMinor.toString());
  if (validatedAmountMinor !== booking.totalFareMinor || validatedAmountMinor !== storedAmountMinor) {
    return { status: "failed" };
  }

  if (payment.currency !== "BDT" || payment.amount.currency !== "BDT") {
    return { status: "failed" };
  }

  // Insert notification record after successful validation.
  let notification = reclaimedNotification ?? (await paymentNotificationsCollection.findOne({ validationId: valId }));
  if (!notification) {
    const claimToken = new ObjectId();
    const toInsert: PaymentNotification = {
      _id: new ObjectId(),
      validationId: validatedValId,
      tranId: validatedTranId,
      bookingId: booking._id as ObjectId,
      holdId: booking.holdId,
      rawStatus: validatedStatus || status || "VALIDATED",
      status: "processing",
      amountMinor: validatedAmountMinor,
      claimToken,
      claimedAt: now,
      leaseExpiresAt: new Date(now.getTime() + CONFIRMATION_LEASE_MS),
      attempts: 1,
      lastError: null,
      completedAt: null,
      receivedAt: now,
    };
    try {
      await paymentNotificationsCollection.insertOne(toInsert);
      notification = toInsert;
    } catch (error) {
      // duplicate key on validationId => already handled
      const existing = await paymentNotificationsCollection.findOne({ validationId: valId });
      if (!existing) throw error;
      if (tranId !== existing.tranId) {
        return { status: "failed" };
      }
      if (existing.status === "ignored_late_success") {
        const existingPayment = await paymentsCollection.findOne({ tranId: existing.tranId });
        if (existingPayment?.status === "succeeded_unfulfilled") {
          return { status: "succeeded_unfulfilled" };
        }
        return { status: "pending" };
      }
      if (existing.status === "processed") {
        const existingPayment = await paymentsCollection.findOne({ tranId: existing.tranId });
        const existingBooking = existingPayment ? await bookingsCollection.findOne({ _id: existingPayment.bookingId }) : null;
        if (existingBooking?.bookingStatus === "confirmed" && existingPayment?.status === "succeeded") {
          return { status: "duplicate" };
        }
        return { status: "pending" };
      }
      return { status: "pending" };
    }
  } else if (notification.status !== "processing") {
    if (tranId !== notification.tranId) {
      return { status: "failed" };
    }
    if (notification.status === "ignored_late_success") {
      const existingPayment = await paymentsCollection.findOne({ tranId: notification.tranId });
      if (existingPayment?.status === "succeeded_unfulfilled") {
        return { status: "succeeded_unfulfilled" };
      }
      return { status: "pending" };
    }
    if (notification.status === "processed") {
      const existingPayment = await paymentsCollection.findOne({ tranId: notification.tranId });
      const existingBooking = existingPayment ? await bookingsCollection.findOne({ _id: existingPayment.bookingId }) : null;
      if (existingBooking?.bookingStatus === "confirmed" && existingPayment?.status === "succeeded") {
        return { status: "duplicate" };
      }
      return { status: "pending" };
    }
    return { status: "pending" };
  }

  const processingNotification = notification as PaymentNotification & { _id: ObjectId };
  if (processingNotification.status !== "processing") {
    return { status: "pending" };
  }

  // Run lazy expiry before confirmation decision.
  await runLazyExpiry(new Date());

  const freshBooking = await bookingsCollection.findOne({ _id: booking._id });
  const freshPayment = await paymentsCollection.findOne({ _id: payment._id });
  const freshHold = await holdsCollection.findOne({ _id: booking.holdId });
  if (!freshBooking || !freshPayment || !freshHold) {
    return { status: "pending" };
  }

  const bankTranId = asString(validation.bank_tran_id) || null;

  const isLate = freshHold.status !== "active" || freshHold.expiresAt <= new Date() || ["failed", "cancelled", "expired"].includes(freshBooking.bookingStatus);

  if (freshPayment.currency !== "BDT" || freshPayment.amount.currency !== "BDT") {
    return { status: "failed" };
  }

  if (isLate && freshBooking.bookingStatus !== "confirmed") {
    const lateAllowed: Payment["status"][] = ["pending", "failed", "cancelled", "expired", "succeeded_unfulfilled"];
    if (!lateAllowed.includes(freshPayment.status)) {
      return { status: "pending" };
    }
    return markLateSuccess({
      booking: freshBooking as BookingDocument & { _id: ObjectId },
      payment: freshPayment as Payment & { _id: ObjectId },
      notificationId: processingNotification._id as ObjectId,
      notificationClaimToken: processingNotification.claimToken,
      valId: validatedValId,
      bankTranId,
      amountMinor: validatedAmountMinor,
      now: new Date(),
    });
  }

  const confirmationAllowed: Payment["status"][] = ["pending", "succeeded"];
  if (!confirmationAllowed.includes(freshPayment.status)) {
    return { status: "pending" };
  }

  return confirmBookingFromPayment({
    booking: freshBooking as BookingDocument & { _id: ObjectId },
    payment: freshPayment as Payment & { _id: ObjectId },
    notificationId: processingNotification._id as ObjectId,
    notificationClaimToken: processingNotification.claimToken,
    valId: validatedValId,
    bankTranId,
    amountMinor: validatedAmountMinor,
    now: new Date(),
  });
};

export default {
  loadAllPayments,
  initPayment,
  completePayment,
};












