import { ObjectId } from "mongodb";
import { connectToMongoDB, db } from "../src/config/db.ts";
import { tripCollection, tripSeatCollection } from "../src/modules/trip/trip.model.ts";
import { bookingsCollection, holdsCollection } from "../src/modules/booking/booking.model.ts";
import { paymentsCollection } from "../src/modules/payment/payment.model.ts";

type BookingSeedStatus = "confirmed" | "pending_payment" | "expired" | "cancelled" | "failed";

const STATUS_PLAN: BookingSeedStatus[] = [
  // 50 total: 20 confirmed, 15 pending_payment, 5 expired, 5 cancelled, 5 failed
  ...Array<BookingSeedStatus>(20).fill("confirmed"),
  ...Array<BookingSeedStatus>(15).fill("pending_payment"),
  ...Array<BookingSeedStatus>(5).fill("expired"),
  ...Array<BookingSeedStatus>(5).fill("cancelled"),
  ...Array<BookingSeedStatus>(5).fill("failed"),
];

const FIRST_NAMES = ["Rahim", "Karim", "Ayesha", "Nusrat", "Jamal", "Sadia", "Tanvir", "Farhana", "Imran", "Mina", "Hasan", "Rafiq", "Sumaiya", "Nabila", "Arif", "Shila", "Mahin", "Tania", "Sabbir", "Rumana"];
const LAST_NAMES = ["Uddin", "Ahmed", "Rahman", "Khan", "Hossain", "Islam", "Akter", "Begum", "Chowdhury", "Sarker"];
const GENDERS = ["male", "female", "other"] as const;

function pad(n: number) {
  return String(n).padStart(2, "0");
}

function makeRef(i: number) {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let n = 100000 + i * 97;
  let out = "RWL";
  for (let j = 0; j < 6; j++) {
    out += chars[n % chars.length];
    n = Math.floor(n / chars.length) + (j + 1) * 13;
  }
  return out;
}

function makeTranId(i: number) {
  return `RWLFAKE${String(i + 1).padStart(4, "0")}SEED`;
}

function pickName(i: number) {
  return `${FIRST_NAMES[i % FIRST_NAMES.length]} ${LAST_NAMES[(Math.floor(i / FIRST_NAMES.length) + i) % LAST_NAMES.length]}`;
}

function minorToBdtString(amountMinor: number) {
  const whole = Math.floor(amountMinor / 100);
  const fraction = amountMinor % 100;
  return `${whole}.${String(fraction).padStart(2, "0")}`;
}

async function main() {
  await connectToMongoDB();

  const existingSeed = await bookingsCollection.countDocuments({ contactEmail: { $regex: /^fake-booking-\d+@example\.test$/ } });
  if (existingSeed >= 50) {
    console.log(`Found ${existingSeed} existing fake booking records (fake-booking-*@example.test). Nothing to do.`);
    return;
  }

  const users = await db.collection("user").find({}, { projection: { _id: 1 } }).limit(10).toArray();
  const fallbackUserId = "000000000000000000000001";
  const userIds = users.length > 0 ? users.map((u) => String(u._id)) : [fallbackUserId];

  const trips = await tripCollection
    .find({ status: "scheduled" })
    .sort({ journeyDate: 1, createdAt: 1 })
    .limit(30)
    .toArray();

  if (trips.length === 0) {
    throw new Error("No scheduled trips found. Seed trips first.");
  }

  const stationIds = Array.from(new Set(trips.flatMap((t) => [String(t.originStationId), String(t.destinationStationId)])))
    .map((id) => new ObjectId(id));
  const stations = await db.collection("stations").find({ _id: { $in: stationIds } }).toArray();
  const stationById = new Map(stations.map((s) => [String(s._id), s]));

  const now = new Date();
  let created = 0;
  let seatCursorByTrip = new Map<string, number>();

  for (let i = 0; i < STATUS_PLAN.length; i++) {
    const status = STATUS_PLAN[i];
    const trip = trips[i % trips.length];
    const tripId = trip._id!;
    const tripKey = String(tripId);

    const userId = userIds[i % userIds.length];
    const seatCount = (i % 3) + 1; // 1-3 seats
    const holdId = new ObjectId();
    const bookingId = new ObjectId();
    const createdAt = new Date(now.getTime() - (STATUS_PLAN.length - i) * 15 * 60 * 1000);
    const updatedAt = new Date(createdAt.getTime() + 2 * 60 * 1000);
    const expiresAt = new Date(createdAt.getTime() + 10 * 60 * 1000);

    const originStation = stationById.get(String(trip.originStationId));
    const destStation = stationById.get(String(trip.destinationStationId));
    const boardingStationName = String(originStation?.name ?? trip.origin);
    const destinationStationName = String(destStation?.name ?? trip.destination);

    // Pick seat numbers. For statuses that occupy seats, reserve real available seats.
    let seatNumbers: number[] = [];
    if (status === "confirmed" || status === "pending_payment") {
      // find available seats for this trip
      const availableSeats = await tripSeatCollection
        .find({ tripId, status: "available" })
        .sort({ seatNumber: 1 })
        .limit(seatCount)
        .toArray();

      if (availableSeats.length < seatCount) {
        console.log(`Skipping booking ${i + 1} (${status}) - not enough available seats on trip ${tripKey}`);
        continue;
      }

      seatNumbers = availableSeats.map((s) => s.seatNumber);
      const seatStatus = status === "confirmed" ? "booked" : "held";
      const holdExpiresAt = status === "pending_payment" ? expiresAt : null;

      const updateResult = await tripSeatCollection.updateMany(
        { tripId, seatNumber: { $in: seatNumbers }, status: "available" },
        {
          $set: {
            status: seatStatus,
            holdId: status === "pending_payment" ? holdId : null,
            bookingId: status === "confirmed" ? bookingId : null,
            holdExpiresAt,
          },
        }
      );

      if (updateResult.modifiedCount !== seatNumbers.length) {
        // rollback any partial claim (best effort) - shouldn't happen with this filter but be safe
        await tripSeatCollection.updateMany(
          { tripId, seatNumber: { $in: seatNumbers }, bookingId, status: "booked" },
          { $set: { status: "available", holdId: null, bookingId: null, holdExpiresAt: null } }
        );
        await tripSeatCollection.updateMany(
          { tripId, seatNumber: { $in: seatNumbers }, holdId, status: "held" },
          { $set: { status: "available", holdId: null, bookingId: null, holdExpiresAt: null } }
        );
        console.log(`Skipping booking ${i + 1} (${status}) - seat claim race on trip ${tripKey}`);
        continue;
      }
    } else {
      // expired/cancelled/failed: no seat occupancy. Pick deterministic seat numbers for record.
      const cursor = seatCursorByTrip.get(tripKey) ?? 1;
      seatNumbers = Array.from({ length: seatCount }, (_, k) => ((cursor + k - 1) % 100) + 1);
      seatCursorByTrip.set(tripKey, cursor + seatCount);
    }

    const fareAmountMinor = trip.fare.amountMinor;
    const totalFareMinor = fareAmountMinor * seatNumbers.length;
    const passengers = seatNumbers.map((seatNumber, idx) => {
      const pIndex = i * 3 + idx;
      return {
        seatNumber,
        name: pickName(pIndex),
        age: 18 + ((pIndex * 7) % 50),
        gender: GENDERS[pIndex % GENDERS.length],
        idType: (pIndex % 2 === 0 ? "nid" : null) as "nid" | "birth_registration" | null,
        idLast4: pIndex % 2 === 0 ? String(1000 + (pIndex % 9000)) : null,
      };
    });

    const holdStatus = status === "confirmed" ? "confirmed"
      : status === "pending_payment" ? "active"
      : status === "expired" ? "expired"
      : "released";

    const bookingStatus = status === "pending_payment" ? "pending_payment" : status;
    const paymentStatus = status === "confirmed" ? "succeeded"
      : status === "pending_payment" ? "pending"
      : status === "expired" ? "expired"
      : status === "cancelled" ? "cancelled"
      : "failed";

    const isConfirmed = status === "confirmed";

    const holdDoc = {
      _id: holdId,
      userId,
      tripId,
      seatNumbers,
      bookingId,
      status: holdStatus as "active" | "confirmed" | "expired" | "released",
      expiresAt,
      createdAt,
      confirmationStartedAt: isConfirmed ? updatedAt : null,
      confirmationClaimToken: null,
      confirmationLeaseExpiresAt: null,
    };

    const bookingDoc = {
      _id: bookingId,
      userId,
      tripId,
      holdId,
      bookingReference: isConfirmed ? makeRef(i) : null,
      contactEmail: `fake-booking-${i + 1}@example.test`,
      contactPhone: `+8801700${String(100000 + i).slice(-6)}`,
      passengers,
      boardingStationId: trip.originStationId,
      destinationStationId: trip.destinationStationId,
      boardingStationName,
      destinationStationName,
      seatNumbers,
      fare: {
        amountMinor: fareAmountMinor,
        currency: "BDT" as const,
      },
      totalFareMinor,
      totalPaidMinor: isConfirmed ? totalFareMinor : null,
      bookingStatus: bookingStatus as any,
      paymentStatus: paymentStatus as any,
      emailStatus: (isConfirmed ? "sent" : "not_sent") as "not_sent" | "sending" | "sent" | "failed",
      exceptionFlag: false,
      checkedOutAt: status === "expired" ? null : updatedAt,
      confirmedAt: isConfirmed ? updatedAt : null,
      createdAt,
      updatedAt,
      confirmationPhase: (isConfirmed ? "completed" : "idle") as "idle" | "confirming" | "post_booking" | "completed",
      confirmationClaimToken: null,
      confirmationStartedAt: isConfirmed ? updatedAt : null,
      confirmationLeaseExpiresAt: null,
      confirmationAttempts: isConfirmed ? 1 : 0,
      confirmationCompletedAt: isConfirmed ? updatedAt : null,
      emailClaimToken: null,
      emailClaimedAt: isConfirmed ? updatedAt : null,
      emailLeaseExpiresAt: null,
      emailAttemptCount: isConfirmed ? 1 : 0,
      emailProviderMessageId: isConfirmed ? `fake-smtp-${i + 1}` : null,
      emailSentAt: isConfirmed ? updatedAt : null,
      emailLastError: null,
    };

    await holdsCollection.insertOne(holdDoc as any);
    await bookingsCollection.insertOne(bookingDoc as any);

    // Create payment record for statuses that reached checkout
    if (status === "confirmed" || status === "pending_payment" || status === "failed" || status === "cancelled") {
      const paymentDoc = {
        _id: new ObjectId(),
        bookingId,
        provider: "sslcommerz" as const,
        environment: "sandbox" as const,
        tranId: makeTranId(i),
        sessionKey: status === "pending_payment" ? `fake-session-${i + 1}` : null,
        validationId: isConfirmed ? `FAKE-VAL-${String(i + 1).padStart(4, "0")}` : null,
        bankTranId: isConfirmed ? `FAKE-BANK-${String(i + 1).padStart(4, "0")}` : null,
        amount: { amountMinor: totalFareMinor, currency: "BDT" as const },
        currency: "BDT" as const,
        status: paymentStatus as any,
        confirmationClaimToken: null,
        confirmationLeaseExpiresAt: null,
        createdAt,
        updatedAt,
      };
      await paymentsCollection.insertOne(paymentDoc as any);
    }

    created++;
    console.log(`Created booking ${i + 1}/${STATUS_PLAN.length}: ${status} seats=${seatNumbers.join(",")} trip=${tripKey} total=${minorToBdtString(totalFareMinor)} BDT`);
  }

  console.log(`\nDone. Created ${created} fake bookings.`);
}

main()
  .catch((err) => {
    console.error("Seed failed:", err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await db.client.close();
  });
