import { ObjectId } from "mongodb";
import { db } from "../../config/db.ts";
import { runLazyExpiry } from "../../lib/lazy-expiry.ts";
import { trainCollection } from "../train/train.model.ts";
import { tripCollection, tripSeatCollection } from "../trip/trip.model.ts";
import {
  bookingsCollection,
  holdsCollection,
  type BookingDocument,
  type BookingPassenger,
  type HoldDocument,
  type PassengerGender,
  type PassengerIdType,
} from "./booking.model.ts";

export type HoldInput = {
  tripId: string;
  seatNumbers: number[];
  contactEmail: string;
  contactPhone: string;
  passengers: Array<{
    seatNumber: number;
    name: string;
    age: number;
    gender: PassengerGender;
    idType: PassengerIdType | null;
    idLast4: string | null;
  }>;
};

export type HoldResult = {
  bookingId: string;
  holdId: string;
  seatNumbers: number[];
  fareBdt: number;
  bookingStatus: "pending_payment";
  paymentStatus: "pending";
  expiresAt: string;
};

export type BookingReview = {
  bookingId: string;
  bookingReference: string | null;
  bookingStatus: BookingDocument["bookingStatus"];
  paymentStatus: BookingDocument["paymentStatus"];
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
  passengers: BookingPassenger[];
  seatNumbers: number[];
  fare: BookingDocument["fare"];
  totalFareMinor: number;
  expiresAt: string | null;
};

export class BookingError extends Error {
  code: string;
  status: number;

  constructor(code: string, message: string, status = 400) {
    super(message);
    this.code = code;
    this.status = status;
  }
}

export class HoldError extends BookingError {}

const HOLD_MINUTES = 10;

const dhakaDateFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Dhaka",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

const dhakaTimeFormatter = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Dhaka",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

function toDhakaDate(value: Date) {
  return dhakaDateFormatter.format(value);
}

function toDhakaTime(value: Date) {
  return dhakaTimeFormatter.format(value);
}

function getDayOffset(arrivalAt: Date, departureAt: Date) {
  const arrivalDay = Date.parse(`${toDhakaDate(arrivalAt)}T00:00:00Z`);
  const departureDay = Date.parse(`${toDhakaDate(departureAt)}T00:00:00Z`);

  return Math.max(0, Math.round((arrivalDay - departureDay) / 86_400_000));
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function asTrimmedString(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed ? trimmed : null;
}

function isValidEmail(value: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

function parseSeatNumbers(value: unknown): number[] {
  if (!Array.isArray(value) || value.length === 0) {
    throw new HoldError("INVALID_SEATS", "At least one seat must be selected.");
  }

  const seats = value.map((item) => {
    if (typeof item !== "number" || !Number.isInteger(item) || item < 1 || item > 100) {
      throw new HoldError("INVALID_SEATS", "Seat numbers must be integers between 1 and 100.");
    }
    return item;
  });

  const unique = Array.from(new Set(seats)).sort((a, b) => a - b);
  if (unique.length !== seats.length) {
    throw new HoldError("INVALID_SEATS", "Duplicate seat numbers are not allowed.");
  }

  return unique;
}

function parsePassengers(value: unknown, seatNumbers: number[]): BookingPassenger[] {
  if (!Array.isArray(value) || value.length === 0) {
    throw new HoldError(
      "VALIDATION_ERROR",
      "One passenger is required for each selected seat.",
      400,
    );
  }

  const passengers = value.map((item, index) => {
    if (!isPlainObject(item)) {
      throw new HoldError("VALIDATION_ERROR", `Passenger ${index + 1} is invalid.`, 400);
    }

    const seatNumber = item.seatNumber;
    if (
      typeof seatNumber !== "number" ||
      !Number.isInteger(seatNumber) ||
      !seatNumbers.includes(seatNumber)
    ) {
      throw new HoldError(
        "VALIDATION_ERROR",
        `Passenger ${index + 1} must be assigned to a selected seat.`,
        400,
      );
    }

    const name = asTrimmedString(item.name);
    if (!name) {
      throw new HoldError("VALIDATION_ERROR", `Passenger name is required for seat ${seatNumber}.`, 400);
    }

    const age = item.age;
    if (typeof age !== "number" || !Number.isInteger(age) || age < 1 || age > 120) {
      throw new HoldError("VALIDATION_ERROR", `Passenger age must be an integer between 1 and 120 for seat ${seatNumber}.`, 400);
    }

    const gender = item.gender;
    if (gender !== "female" && gender !== "male" && gender !== "other") {
      throw new HoldError("VALIDATION_ERROR", `Passenger gender is invalid for seat ${seatNumber}.`, 400);
    }

    const idType = item.idType;
    if (idType !== null && idType !== "nid" && idType !== "birth_registration") {
      throw new HoldError("VALIDATION_ERROR", `Passenger ID type is invalid for seat ${seatNumber}.`, 400);
    }

    const idLast4Raw = item.idLast4;
    let idLast4: string | null = null;
    if (idLast4Raw === null || idLast4Raw === undefined || idLast4Raw === "") {
      idLast4 = null;
    } else if (typeof idLast4Raw === "string" && /^\d{4}$/.test(idLast4Raw.trim())) {
      idLast4 = idLast4Raw.trim();
    } else {
      throw new HoldError(
        "VALIDATION_ERROR",
        `Passenger ID last 4 digits must be exactly 4 digits for seat ${seatNumber}.`,
        400,
      );
    }

    if ((idType === null) !== (idLast4 === null)) {
      throw new HoldError(
        "VALIDATION_ERROR",
        `Provide both ID type and last 4 digits for seat ${seatNumber}, or leave both empty.`,
        400,
      );
    }

    return {
      seatNumber,
      name,
      age,
      gender: gender as PassengerGender,
      idType: (idType as PassengerIdType | null) ?? null,
      idLast4,
    };
  });

  const passengerSeats = passengers.map((p) => p.seatNumber).sort((a, b) => a - b);
  const sameLength = passengerSeats.length === seatNumbers.length;
  const sameSet = sameLength && passengerSeats.every((seat, i) => seat === seatNumbers[i]);
  if (!sameSet) {
    throw new HoldError(
      "VALIDATION_ERROR",
      "Passengers must match selected seats exactly (one passenger per seat).",
      400,
    );
  }

  return passengers.sort((a, b) => a.seatNumber - b.seatNumber);
}

function parseHoldInput(body: unknown): HoldInput {
  if (!isPlainObject(body)) {
    throw new HoldError("VALIDATION_ERROR", "Request body is required.", 400);
  }

  const tripId = asTrimmedString(body.tripId);
  if (!tripId || !ObjectId.isValid(tripId)) {
    throw new HoldError("VALIDATION_ERROR", "A valid tripId is required.", 400);
  }

  const seatNumbers = parseSeatNumbers(body.seatNumbers);

  const contactEmail = asTrimmedString(body.contactEmail);
  if (!contactEmail || !isValidEmail(contactEmail)) {
    throw new HoldError("VALIDATION_ERROR", "A valid contact email is required.", 400);
  }

  const contactPhone = asTrimmedString(body.contactPhone);
  if (!contactPhone) {
    throw new HoldError("VALIDATION_ERROR", "A contact phone number is required.", 400);
  }

  const passengers = parsePassengers(body.passengers, seatNumbers);

  return { tripId, seatNumbers, contactEmail, contactPhone, passengers };
}

async function releaseHeldSeats(tripId: ObjectId, holdId: ObjectId, now: Date) {
  await tripSeatCollection.updateMany(
    {
      tripId,
      status: "held",
      holdId,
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
}

async function toBookingReview(
  booking: BookingDocument & { _id: ObjectId },
): Promise<BookingReview | null> {
  const trip = await tripCollection.findOne({ _id: booking.tripId });
  if (!trip) {
    return null;
  }

  const [train, hold, stations] = await Promise.all([
    trainCollection.findOne({ _id: trip.trainId }),
    holdsCollection.findOne({ _id: booking.holdId }),
    db
      .collection<{ _id: ObjectId; code: string }>("stations")
      .find(
        { _id: { $in: [trip.originStationId, trip.destinationStationId] } },
        { projection: { code: 1 } },
      )
      .toArray(),
  ]);

  const stationCodes = new Map(
    stations.map((station) => [String(station._id), station.code]),
  );

  return {
    bookingId: String(booking._id),
    bookingReference: booking.bookingReference,
    bookingStatus: booking.bookingStatus,
    paymentStatus: booking.paymentStatus,
    tripId: String(booking.tripId),
    trainNumber: train?.number ?? "",
    trainName: train?.name ?? "",
    journeyDate: trip.journeyDate,
    origin: {
      name: trip.origin,
      code: stationCodes.get(String(trip.originStationId)) ?? "",
    },
    destination: {
      name: trip.destination,
      code: stationCodes.get(String(trip.destinationStationId)) ?? "",
    },
    departureTime: toDhakaTime(trip.departureAt),
    arrivalTime: toDhakaTime(trip.arrivalAt),
    arrivalDayOffset: getDayOffset(trip.arrivalAt, trip.departureAt),
    durationMinutes: Math.max(
      0,
      Math.round((trip.arrivalAt.getTime() - trip.departureAt.getTime()) / 60_000),
    ),
    contactEmail: booking.contactEmail,
    contactPhone: booking.contactPhone,
    passengers: booking.passengers,
    seatNumbers: booking.seatNumbers,
    fare: booking.fare,
    totalFareMinor: booking.totalFareMinor,
    expiresAt: hold?.expiresAt.toISOString() ?? null,
  };
}

const getBookingById = async (
  userId: string,
  roles: string[],
  id: string,
): Promise<BookingReview> => {
  const lookupId = id.trim();
  if (!lookupId) {
    throw new BookingError("VALIDATION_ERROR", "A booking id is required.", 400);
  }

  await runLazyExpiry();

  const booking = await bookingsCollection.findOne(
    ObjectId.isValid(lookupId)
      ? { _id: new ObjectId(lookupId) }
      : { bookingReference: lookupId },
  );

  if (!booking) {
    throw new BookingError("BOOKING_NOT_FOUND", "Booking not found.", 404);
  }

  const isStaff = roles.some((role) => role === "admin" || role === "operator");
  if (!isStaff && booking.userId !== userId) {
    throw new BookingError("BOOKING_NOT_FOUND", "Booking not found.", 404);
  }

  const review = await toBookingReview(booking as BookingDocument & { _id: ObjectId });
  if (!review) {
    throw new BookingError("BOOKING_NOT_FOUND", "Booking could not be loaded.", 404);
  }

  return review;
};

export type BookingPagination = {
  page: number;
  pageSize: number;
  totalItems: number;
  totalPages: number;
  hasNext: boolean;
};

export type BookingListResult = {
  bookings: BookingReview[];
  pagination: BookingPagination;
};

const listBookings = async (
  userId: string,
  roles: string[],
  options?: { tripId?: string; page?: number; pageSize?: number },
): Promise<BookingListResult> => {
  await runLazyExpiry();

  const isStaff = roles.some((role) => role === "admin" || role === "operator");
  const query: Record<string, unknown> = {};
  const tripIdFilter = options?.tripId?.trim();

  if (isStaff) {
    if (tripIdFilter) {
      if (!ObjectId.isValid(tripIdFilter)) {
        throw new BookingError("VALIDATION_ERROR", "A valid tripId is required.", 400);
      }
      query.tripId = new ObjectId(tripIdFilter);
    }
  } else {
    query.userId = userId;
  }

  const pageSizeRaw = options?.pageSize ?? 10;
  const pageRaw = options?.page ?? 1;
  const pageSize = Number.isFinite(pageSizeRaw) ? Math.min(50, Math.max(1, Math.floor(pageSizeRaw))) : 10;
  const requestedPage = Number.isFinite(pageRaw) ? Math.max(1, Math.floor(pageRaw)) : 1;

  const totalItems = await bookingsCollection.countDocuments(query);
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const page = Math.min(requestedPage, totalPages);
  const skip = (page - 1) * pageSize;

  const bookings = await bookingsCollection
    .find(query)
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(pageSize)
    .toArray();

  const results: BookingReview[] = [];
  for (const booking of bookings) {
    const review = await toBookingReview(booking as BookingDocument & { _id: ObjectId });
    if (review) {
      results.push(review);
    }
  }

  return {
    bookings: results,
    pagination: {
      page,
      pageSize,
      totalItems,
      totalPages,
      hasNext: page < totalPages,
    },
  };
};

const createHold = async (userId: string, body: unknown): Promise<HoldResult> => {
  const input = parseHoldInput(body);
  const now = new Date();

  await runLazyExpiry(now);

  const tripObjectId = new ObjectId(input.tripId);
  const trip = await tripCollection.findOne({ _id: tripObjectId });
  if (!trip) {
    throw new HoldError("TRIP_NOT_FOUND", "Trip not found.", 404);
  }

  if (trip.status !== "scheduled") {
    throw new HoldError("TRIP_NOT_FOUND", "Trip is not available for booking.", 404);
  }

  const existingSeats = await tripSeatCollection
    .find({ tripId: tripObjectId, seatNumber: { $in: input.seatNumbers } }, { projection: { seatNumber: 1 } })
    .toArray();
  if (existingSeats.length !== input.seatNumbers.length) {
    throw new HoldError("INVALID_SEATS", "One or more selected seats do not exist for this trip.", 400);
  }

  const holdId = new ObjectId();
  const bookingId = new ObjectId();
  const expiresAt = new Date(now.getTime() + HOLD_MINUTES * 60 * 1000);

  const reservedSeatNumbers: number[] = [];

  for (const seatNumber of input.seatNumbers) {
    const result = await tripSeatCollection.updateOne(
      {
        tripId: tripObjectId,
        seatNumber,
        status: "available",
      },
      {
        $set: {
          status: "held",
          holdId,
          bookingId: null,
          holdExpiresAt: expiresAt,
          updatedAt: now,
        },
      },
    );

    if (result.modifiedCount !== 1) {
      await releaseHeldSeats(tripObjectId, holdId, now);

      if (reservedSeatNumbers.length === 0) {
        throw new HoldError("SEAT_TAKEN", "One or more selected seats are no longer available.", 409);
      }

      throw new HoldError("PARTIAL_SEATS", "Some selected seats could not be held. Please try again.", 409);
    }

    reservedSeatNumbers.push(seatNumber);
  }

  const hold: HoldDocument = {
    _id: holdId,
    userId,
    tripId: tripObjectId,
    seatNumbers: input.seatNumbers,
    bookingId,
    status: "active",
    expiresAt,
    createdAt: now,
    confirmationStartedAt: null,
    confirmationClaimToken: null,
    confirmationLeaseExpiresAt: null,
  };

  const totalFareMinor = trip.fare.amountMinor * input.seatNumbers.length;

  const booking: BookingDocument = {
    _id: bookingId,
    userId,
    tripId: tripObjectId,
    holdId,
    bookingReference: null,
    contactEmail: input.contactEmail,
    contactPhone: input.contactPhone,
    passengers: input.passengers,
    boardingStationId: trip.originStationId,
    destinationStationId: trip.destinationStationId,
    boardingStationName: trip.origin,
    destinationStationName: trip.destination,
    seatNumbers: input.seatNumbers,
    fare: {
      amountMinor: trip.fare.amountMinor,
      currency: "BDT",
    },
    totalFareMinor,
    totalPaidMinor: null,
    bookingStatus: "pending_payment",
    paymentStatus: "pending",
    emailStatus: "not_sent",
    exceptionFlag: false,
    checkedOutAt: null,
    confirmedAt: null,
    createdAt: now,
    updatedAt: now,
    confirmationPhase: "idle",
    confirmationClaimToken: null,
    confirmationStartedAt: null,
    confirmationLeaseExpiresAt: null,
    confirmationAttempts: 0,
    confirmationCompletedAt: null,
    emailClaimToken: null,
    emailClaimedAt: null,
    emailLeaseExpiresAt: null,
    emailAttemptCount: 0,
    emailProviderMessageId: null,
    emailSentAt: null,
    emailLastError: null,
  };

  try {
    await holdsCollection.insertOne(hold);
    await bookingsCollection.insertOne(booking);
  } catch (error) {
    // Compensate: release seats and best-effort cleanup inserted docs.
    await releaseHeldSeats(tripObjectId, holdId, now);
    await holdsCollection.deleteOne({ _id: holdId, status: "active" }).catch(() => undefined);
    await bookingsCollection.deleteOne({ _id: bookingId, bookingStatus: "pending_payment" }).catch(() => undefined);
    throw error;
  }

  return {
    bookingId: String(bookingId),
    holdId: String(holdId),
    seatNumbers: input.seatNumbers,
    fareBdt: trip.fare.amountMinor,
    bookingStatus: "pending_payment",
    paymentStatus: "pending",
    expiresAt: expiresAt.toISOString(),
  };
};

export default {
  createHold,
  getBookingById,
  listBookings,
};
