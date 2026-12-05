import { ObjectId } from "mongodb";
import { runLazyExpiry } from "../../lib/lazy-expiry.ts";
import { tripCollection, tripSeatCollection } from "./trip.model.ts";

export type PublicTrip = {
  tripId: string;
  trainId: string;
  trainNumber: string;
  trainName: string;
  origin: {
    name: string;
    code: string;
  };
  destination: {
    name: string;
    code: string;
  };
  journeyDate: string;
  departureTime: string;
  arrivalTime: string;
  arrivalDayOffset: number;
  durationMinutes: number;
  fare: {
    amountMinor: number;
    currency: "BDT";
  };
  totalSeats: number;
  availableSeats: number;
  status: "scheduled" | "inactive";
};

export type TripSeatView = {
  seatNumber: number;
  status: "available" | "held" | "booked";
};

export type TripSeatsResponse = {
  tripId: string;
  totalSeats: number;
  seats: TripSeatView[];
};

type TripAggregationRow = {
  _id: ObjectId;
  trainId: ObjectId;
  origin: string;
  destination: string;
  journeyDate: string;
  departureAt: Date;
  arrivalAt: Date;
  fare: {
    amountMinor: number;
    currency: "BDT";
  };
  status: "scheduled" | "inactive";
  trainNumber?: string;
  trainName?: string;
  originCode?: string;
  destinationCode?: string;
};

type SeatCountRow = {
  _id: ObjectId;
  totalSeats: number;
  availableSeats: number;
};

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

async function loadSeatCounts(tripIds: ObjectId[], now: Date) {
  if (tripIds.length === 0) {
    return new Map<string, SeatCountRow>();
  }

  const rows = await tripSeatCollection
    .aggregate<SeatCountRow>([
      { $match: { tripId: { $in: tripIds } } },
      {
        $group: {
          _id: "$tripId",
          totalSeats: { $sum: 1 },
          availableSeats: {
            $sum: {
              $cond: [
                {
                  $or: [
                    { $eq: ["$status", "available"] },
                    {
                      $and: [
                        { $eq: ["$status", "held"] },
                        { $ne: ["$holdExpiresAt", null] },
                        { $lte: ["$holdExpiresAt", now] },
                      ],
                    },
                  ],
                },
                1,
                0,
              ],
            },
          },
        },
      },
    ])
    .toArray();

  return new Map(rows.map((row) => [String(row._id), row]));
}

function toPublicTrip(row: TripAggregationRow, seats?: SeatCountRow): PublicTrip {
  return {
    tripId: String(row._id),
    trainId: String(row.trainId),
    trainNumber: row.trainNumber ?? "",
    trainName: row.trainName ?? "",
    origin: {
      name: row.origin,
      code: row.originCode ?? "",
    },
    destination: {
      name: row.destination,
      code: row.destinationCode ?? "",
    },
    journeyDate: row.journeyDate,
    departureTime: toDhakaTime(row.departureAt),
    arrivalTime: toDhakaTime(row.arrivalAt),
    arrivalDayOffset: getDayOffset(row.arrivalAt, row.departureAt),
    durationMinutes: Math.max(
      0,
      Math.round((row.arrivalAt.getTime() - row.departureAt.getTime()) / 60_000),
    ),
    fare: row.fare,
    totalSeats: seats?.totalSeats ?? 0,
    availableSeats: seats?.availableSeats ?? 0,
    status: row.status,
  };
}

const tripDetailPipeline = [
  {
    $lookup: {
      from: "trains",
      localField: "trainId",
      foreignField: "_id",
      as: "train",
    },
  },
  { $unwind: "$train" },
  {
    $lookup: {
      from: "stations",
      localField: "originStationId",
      foreignField: "_id",
      as: "originStation",
    },
  },
  {
    $lookup: {
      from: "stations",
      localField: "destinationStationId",
      foreignField: "_id",
      as: "destinationStation",
    },
  },
  {
    $addFields: {
      trainNumber: "$train.number",
      trainName: "$train.name",
      originCode: { $ifNull: [{ $arrayElemAt: ["$originStation.code", 0] }, ""] },
      destinationCode: {
        $ifNull: [{ $arrayElemAt: ["$destinationStation.code", 0] }, ""],
      },
    },
  },
  {
    $project: {
      trainId: 1,
      origin: 1,
      destination: 1,
      journeyDate: 1,
      departureAt: 1,
      arrivalAt: 1,
      fare: 1,
      status: 1,
      trainNumber: 1,
      trainName: 1,
      originCode: 1,
      destinationCode: 1,
    },
  },
];

const getTripById = async (tripId: string): Promise<PublicTrip | null> => {
  if (!ObjectId.isValid(tripId)) {
    return null;
  }

  await runLazyExpiry();

  const objectId = new ObjectId(tripId);
  const [row] = await tripCollection
    .aggregate<TripAggregationRow>([
      { $match: { _id: objectId } },
      ...tripDetailPipeline,
    ])
    .toArray();

  if (!row) {
    return null;
  }

  const seatCounts = await loadSeatCounts([objectId], new Date());

  return toPublicTrip(row, seatCounts.get(String(row._id)));
};

const getTripSeats = async (tripId: string): Promise<TripSeatsResponse | null> => {
  if (!ObjectId.isValid(tripId)) {
    return null;
  }

  await runLazyExpiry();

  const objectId = new ObjectId(tripId);
  const trip = await tripCollection.findOne(
    { _id: objectId },
    { projection: { _id: 1 } },
  );

  if (!trip) {
    return null;
  }

  const seats = await tripSeatCollection
    .find(
      { tripId: objectId },
      { projection: { _id: 0, seatNumber: 1, status: 1 } },
    )
    .sort({ seatNumber: 1 })
    .toArray();

  if (seats.length !== 100) {
    throw new Error(`Trip ${tripId} does not have exactly 100 seat records.`);
  }

  return {
    tripId,
    totalSeats: 100,
    seats: seats.map((seat) => ({
      seatNumber: seat.seatNumber,
      status: seat.status,
    })),
  };
};

const listUpcomingTrips = async (): Promise<PublicTrip[]> => {
  await runLazyExpiry();

  const now = new Date();
  const today = toDhakaDate(now);

  const rows = await tripCollection
    .aggregate<TripAggregationRow>([
      {
        $match: {
          status: "scheduled",
          journeyDate: { $gte: today },
          departureAt: { $gte: now },
        },
      },
      {
        $lookup: {
          from: "trains",
          localField: "trainId",
          foreignField: "_id",
          as: "train",
        },
      },
      { $unwind: "$train" },
      {
        $lookup: {
          from: "stations",
          localField: "originStationId",
          foreignField: "_id",
          as: "originStation",
        },
      },
      {
        $lookup: {
          from: "stations",
          localField: "destinationStationId",
          foreignField: "_id",
          as: "destinationStation",
        },
      },
      {
        $addFields: {
          trainNumber: "$train.number",
          trainName: "$train.name",
          originCode: { $ifNull: [{ $arrayElemAt: ["$originStation.code", 0] }, ""] },
          destinationCode: {
            $ifNull: [{ $arrayElemAt: ["$destinationStation.code", 0] }, ""],
          },
        },
      },
      {
        $project: {
          trainId: 1,
          origin: 1,
          destination: 1,
          journeyDate: 1,
          departureAt: 1,
          arrivalAt: 1,
          fare: 1,
          status: 1,
          trainNumber: 1,
          trainName: 1,
          originCode: 1,
          destinationCode: 1,
        },
      },
      { $sort: { departureAt: 1 } },
      { $limit: 200 },
    ])
    .toArray();

  const seatCounts = await loadSeatCounts(
    rows.map((row) => row._id),
    now,
  );

  return rows.map((row) => toPublicTrip(row, seatCounts.get(String(row._id))));
};

export default {
  listUpcomingTrips,
  getTripById,
  getTripSeats,
};
