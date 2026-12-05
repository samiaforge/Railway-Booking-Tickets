import { ObjectId } from "mongodb";
import {
  bookingsCollection,
  holdsCollection,
  type BookingDocument,
  type HoldDocument,
} from "../modules/booking/booking.model.ts";
import { tripSeatCollection } from "../modules/trip/trip.model.ts";

const CONFIRMATION_LEASE_MS = 5 * 60 * 1000;

type BookingExpiryResult = "continue" | "abort";

async function expireBooking(
  booking: BookingDocument & { _id: ObjectId },
  now: Date,
): Promise<BookingExpiryResult> {
  if (booking.bookingStatus === "confirmed") {
    return "abort";
  }

  if (
    booking.bookingStatus === "failed" ||
    booking.bookingStatus === "cancelled" ||
    booking.bookingStatus === "expired"
  ) {
    return "continue";
  }

  if (booking.bookingStatus === "pending_payment") {
    const result = await bookingsCollection.updateOne(
      {
        _id: booking._id,
        holdId: booking.holdId,
        bookingStatus: "pending_payment",
      },
      {
        $set: {
          bookingStatus: "expired",
          confirmationPhase: "idle",
          confirmationClaimToken: null,
          confirmationLeaseExpiresAt: null,
          updatedAt: now,
        },
      },
    );

    return result.modifiedCount === 1 ? "continue" : "abort";
  }

  if (booking.bookingStatus === "confirming") {
    if (
      booking.confirmationLeaseExpiresAt &&
      booking.confirmationLeaseExpiresAt > now
    ) {
      return "abort";
    }

    const reclaimToken = new ObjectId();
    const reclaimResult = await bookingsCollection.updateOne(
      {
        _id: booking._id,
        holdId: booking.holdId,
        bookingStatus: "confirming",
        confirmationPhase: "confirming",
        confirmationClaimToken: booking.confirmationClaimToken,
        confirmationLeaseExpiresAt: { $lte: now },
      },
      {
        $set: {
          confirmationClaimToken: reclaimToken,
          confirmationLeaseExpiresAt: new Date(
            now.getTime() + CONFIRMATION_LEASE_MS,
          ),
          confirmationStartedAt: now,
          updatedAt: now,
        },
        $inc: {
          confirmationAttempts: 1,
        },
      },
    );

    if (reclaimResult.modifiedCount !== 1) {
      return "abort";
    }

    const terminalResult = await bookingsCollection.updateOne(
      {
        _id: booking._id,
        holdId: booking.holdId,
        bookingStatus: "confirming",
        confirmationPhase: "confirming",
        confirmationClaimToken: reclaimToken,
        confirmationLeaseExpiresAt: { $gt: now },
      },
      {
        $set: {
          bookingStatus: "expired",
          confirmationPhase: "idle",
          confirmationClaimToken: null,
          confirmationLeaseExpiresAt: null,
          updatedAt: now,
        },
      },
    );

    return terminalResult.modifiedCount === 1 ? "continue" : "abort";
  }

  return "abort";
}

async function expireHold(hold: HoldDocument & { _id: ObjectId }, now: Date) {
  const booking = await bookingsCollection.findOne({
    _id: hold.bookingId,
    holdId: hold._id,
  });

  if (!booking) {
    console.warn(`Lazy expiry skipped hold ${hold._id}: linked booking is missing.`);
    return false;
  }

  const bookingResult = await expireBooking(booking, now);

  if (bookingResult !== "continue") {
    return false;
  }

  const currentHold = await holdsCollection.findOne({ _id: hold._id });

  if (!currentHold) {
    console.warn(`Lazy expiry skipped hold ${hold._id}: hold is missing.`);
    return false;
  }

  if (currentHold.status === "confirmed") {
    return false;
  }

  if (currentHold.status === "active") {
    if (
      currentHold.confirmationLeaseExpiresAt &&
      currentHold.confirmationLeaseExpiresAt > now
    ) {
      return false;
    }

    const isProtectedByExpiredLease =
      currentHold.confirmationClaimToken !== null &&
      currentHold.confirmationLeaseExpiresAt !== null;

    const filter = isProtectedByExpiredLease
      ? {
          _id: currentHold._id,
          status: "active" as const,
          confirmationClaimToken: currentHold.confirmationClaimToken,
          confirmationLeaseExpiresAt: { $lte: now },
        }
      : {
          _id: currentHold._id,
          status: "active" as const,
          expiresAt: { $lte: now },
          confirmationClaimToken: null,
        };

    const holdResult = await holdsCollection.updateOne(filter, {
      $set: {
        status: "expired",
        confirmationClaimToken: null,
        confirmationLeaseExpiresAt: null,
      },
    });

    if (holdResult.modifiedCount !== 1) {
      return false;
    }
  }

  await tripSeatCollection.updateMany(
    {
      tripId: currentHold.tripId,
      status: "held",
      holdId: currentHold._id,
    },
    {
      $set: {
        status: "available",
        holdId: null,
        bookingId: null,
        holdExpiresAt: null,
        updatedAt: now,
      },
    },
  );

  await tripSeatCollection.updateMany(
    {
      tripId: currentHold.tripId,
      status: "booked",
      bookingId: currentHold.bookingId,
    },
    {
      $set: {
        status: "available",
        holdId: null,
        bookingId: null,
        holdExpiresAt: null,
        updatedAt: now,
      },
    },
  );

  return true;
}

export async function runLazyExpiry(now = new Date()) {
  const candidates = await holdsCollection
    .find({
      status: { $in: ["active", "expired", "released"] },
      $or: [
        { expiresAt: { $lte: now } },
        { status: { $in: ["expired", "released"] } },
        {
          confirmationClaimToken: { $ne: null },
          confirmationLeaseExpiresAt: { $lte: now },
        },
      ],
    })
    .toArray();

  let expiredCount = 0;

  for (const hold of candidates) {
    try {
      if (await expireHold(hold, now)) {
        expiredCount += 1;
      }
    } catch (error) {
      console.error(`Lazy expiry failed for hold ${hold._id}`, error);
    }
  }

  return expiredCount;
}
