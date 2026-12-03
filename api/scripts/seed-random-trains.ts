import { ObjectId } from "mongodb";
import { connectToMongoDB, db } from "../src/config/db.ts";
import { tripCollection, tripSeatCollection } from "../src/modules/trip/trip.model.ts";

const stationSpecs = [
  { code: "DKC", name: "Dhaka Central Demo Station", city: "Dhaka" },
  { code: "CTG", name: "Chattogram Demo Station", city: "Chattogram" },
  { code: "SYL", name: "Sylhet Demo Station", city: "Sylhet" },
  { code: "RAJ", name: "Rajshahi Demo Station", city: "Rajshahi" },
  { code: "KHU", name: "Khulna Demo Station", city: "Khulna" },
  { code: "BAR", name: "Barishal Demo Station", city: "Barishal" },
  { code: "RAN", name: "Rangpur Demo Station", city: "Rangpur" },
  { code: "MYM", name: "Mymensingh Demo Station", city: "Mymensingh" },
  { code: "COM", name: "Comilla Demo Station", city: "Comilla" },
  { code: "NAO", name: "Naogaon Demo Station", city: "Naogaon" },
  { code: "JES", name: "Jessore Demo Station", city: "Jessore" },
  { code: "FAR", name: "Faridpur Demo Station", city: "Faridpur" },
  { code: "HAB", name: "Habiganj Demo Station", city: "Habiganj" },
  { code: "BOG", name: "Bogra Demo Station", city: "Bogra" },
  { code: "DIN", name: "Dinajpur Demo Station", city: "Dinajpur" },
  { code: "SAT", name: "Satkhira Demo Station", city: "Satkhira" },
  { code: "PIR", name: "Pirojpur Demo Station", city: "Pirojpur" },
  { code: "NET", name: "Netrokona Demo Station", city: "Netrokona" },
  { code: "LAL", name: "Lalmonirhat Demo Station", city: "Lalmonirhat" },
  { code: "BAN", name: "Bandarban Demo Station", city: "Bandarban" },
];

const trainPrefixes = [
  "Suborno",
  "Meghna",
  "Padma",
  "Jamuna",
  "Sundarbans",
  "Brahmaputra",
  "Karnaphuli",
  "Madhumati",
  "Shitalakshya",
  "Tista",
];

const trainSuffixes = ["Express", "Intercity", "Mail", "Comet", "Local"];

let seedValue = 20261203;

function random() {
  seedValue = (seedValue * 1664525 + 1013904223) >>> 0;
  return seedValue / 2 ** 32;
}

function pick<T>(items: T[]) {
  return items[Math.floor(random() * items.length)];
}

function pad(value: number) {
  return String(value).padStart(2, "0");
}

function getBangladeshDate(daysFromNow: number) {
  const date = new Date(Date.now() + daysFromNow * 24 * 60 * 60 * 1000);

  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Dhaka",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

function asObjectId(value: unknown) {
  return value instanceof ObjectId ? value : new ObjectId(String(value));
}

async function ensureIndexes() {
  await db.collection("trains").createIndex({ number: 1 }, { unique: true });
  await db.collection("stations").createIndex({ code: 1 }, { unique: true });
  await tripCollection.createIndex({ trainId: 1, journeyDate: 1 });
  await tripCollection.createIndex({ journeyDate: 1, status: 1 });
  await tripCollection.createIndex({
    originStationId: 1,
    destinationStationId: 1,
    journeyDate: 1,
    status: 1,
  });
  await tripSeatCollection.createIndex({ tripId: 1, seatNumber: 1 }, { unique: true });
  await tripSeatCollection.createIndex({ tripId: 1, status: 1 });
}

async function backfillJourneyDates() {
  const scheduledTrips = await tripCollection
    .find(
      { status: "scheduled" },
      { projection: { trainId: 1, journeyDate: 1 } },
    )
    .sort({ journeyDate: 1 })
    .toArray();
  const journeyDateByTrainId = new Map<string, string>();

  for (const trip of scheduledTrips) {
    const trainId = String(trip.trainId);

    if (!journeyDateByTrainId.has(trainId)) {
      journeyDateByTrainId.set(trainId, trip.journeyDate);
    }
  }

  const trains = await db
    .collection("trains")
    .find({ journeyDate: { $exists: false } }, { projection: { _id: 1 } })
    .toArray();
  let updated = 0;

  for (const train of trains) {
    const result = await db.collection("trains").updateOne(
      { _id: train._id, journeyDate: { $exists: false } },
      {
        $set: {
          journeyDate:
            journeyDateByTrainId.get(String(train._id)) ?? getBangladeshDate(0),
        },
      },
    );

    updated += result.modifiedCount;
  }

  return updated;
}

async function ensureStations() {
  const codes = stationSpecs.map((station) => station.code);
  const existing = await db
    .collection("stations")
    .find({ code: { $in: codes } }, { projection: { code: 1 } })
    .toArray();
  const existingCodes = new Set(existing.map((station) => station.code));
  const missing = stationSpecs.filter((station) => !existingCodes.has(station.code));

  if (missing.length > 0) {
    await db.collection("stations").insertMany(
      missing.map((station) => ({
        ...station,
        createdAt: new Date(),
      })),
    );
  }

  const stations = await db
    .collection("stations")
    .find({ code: { $in: codes } })
    .toArray();
  const byCode = new Map<string, ObjectId>();

  for (const station of stations) {
    byCode.set(station.code, asObjectId(station._id));
  }

  return byCode;
}

async function runSeed() {
  await connectToMongoDB();
  await ensureIndexes();

  const admin = await db
    .collection("user")
    .findOne({ role: "admin" }, { projection: { _id: 1 } });

  if (!admin) {
    throw new Error("An admin user is required before trains can be seeded.");
  }

  const stationIds = await ensureStations();
  const backfilledJourneyDates = await backfillJourneyDates();
  const trainNumbers = Array.from({ length: 20 }, (_, index) => String(801 + index));
  const existingTrains = await db
    .collection("trains")
    .find({ number: { $in: trainNumbers } }, { projection: { number: 1 } })
    .toArray();
  const existingNumbers = new Set(existingTrains.map((train) => train.number));
  const numbersToCreate = trainNumbers.filter((number) => !existingNumbers.has(number));

  let createdTrains = 0;
  let createdTrips = 0;
  let createdSeats = 0;

  for (const [index, number] of numbersToCreate.entries()) {
    const origin = pick(stationSpecs);
    let destination = pick(stationSpecs);

    while (destination.code === origin.code) {
      destination = pick(stationSpecs);
    }

    const departureHour = 5 + Math.floor(random() * 17);
    const minute = Math.floor(random() * 12) * 5;
    const arrivalHour = (departureHour + 2 + Math.floor(random() * 5)) % 24;
    const departureTime = `${pad(departureHour)}:${pad(minute)}`;
    const arrivalTime = `${pad(arrivalHour)}:${pad(minute)}`;
    const fareAmountMinor = 45000 + Math.floor(random() * 101) * 1000;
    const now = new Date(Date.now() + index * 1000);
    const journeyDate = getBangladeshDate(1 + index);

    const trainDocument = {
      name: `${pick(trainPrefixes)} ${pick(trainSuffixes)} Demo Train`,
      number,
      origin: origin.name,
      destination: destination.name,
      journeyDate,
      departureTime,
      arrivalTime,
      timezone: "Asia/Dhaka" as const,
      fare: {
        amountMinor: fareAmountMinor,
        currency: "BDT" as const,
      },
      capacity: 100 as const,
      createdBy: String(admin._id),
      createdAt: now,
      updatedAt: now,
    };

    const trainResult = await db.collection("trains").insertOne(trainDocument);
    createdTrains += 1;

    const departureAt = new Date(`${journeyDate}T${departureTime}:00+06:00`);
    let arrivalAt = new Date(`${journeyDate}T${arrivalTime}:00+06:00`);

    if (arrivalAt <= departureAt) {
      arrivalAt = new Date(arrivalAt.getTime() + 24 * 60 * 60 * 1000);
    }

    const tripResult = await tripCollection.insertOne({
      trainId: trainResult.insertedId,
      origin: trainDocument.origin,
      destination: trainDocument.destination,
      originStationId: stationIds.get(origin.code)!,
      destinationStationId: stationIds.get(destination.code)!,
      journeyDate,
      departureAt,
      arrivalAt,
      fare: trainDocument.fare,
      status: "scheduled",
      createdAt: now,
    });
    createdTrips += 1;

    const seatDocuments = Array.from({ length: 100 }, (_, seatIndex) => ({
      tripId: tripResult.insertedId,
      seatNumber: seatIndex + 1,
      status: "available" as const,
      holdId: null,
      bookingId: null,
      holdExpiresAt: null,
      createdAt: now,
    }));

    await tripSeatCollection.insertMany(seatDocuments);
    createdSeats += seatDocuments.length;
  }

  console.log(
    `Seed complete: ${createdTrains} trains, ${createdTrips} trips, ${createdSeats} seats created; ${backfilledJourneyDates} train dates backfilled.`,
  );
}

try {
  await runSeed();
} finally {
  await db.client.close();
}
