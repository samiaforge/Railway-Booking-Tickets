import { ObjectId } from "mongodb";
import { tripCollection } from "../trip/trip.model.ts";
import { trainCollection, type Train, type TrainDocument } from "./train.model.ts";

export type CreateTrainInput = {
  name: string;
  number: string;
  origin: string;
  destination: string;
  journeyDate: string;
  departureTime: string;
  arrivalTime: string;
  fareBdt: number;
};

export type UpdateTrainResult =
  | { status: "ok"; train: Train }
  | { status: "not_found" }
  | { status: "duplicate" };

function toObjectId(id: string) {
  return ObjectId.isValid(id) ? new ObjectId(id) : null;
}

function toTrain(document: TrainDocument, seatsLeft = 0): Train {
  // Older seed documents may store dates as strings, so normalize them here.
  return {
    _id: String(document._id),
    name: document.name,
    number: document.number,
    origin: document.origin,
    destination: document.destination,
    journeyDate: document.journeyDate ?? "",
    departureTime: document.departureTime,
    arrivalTime: document.arrivalTime,
    timezone: document.timezone,
    fare: document.fare,
    capacity: document.capacity,
    seatsLeft,
    createdBy: document.createdBy ?? "",
    createdAt: new Date(document.createdAt).toISOString(),
    updatedAt: new Date(document.updatedAt).toISOString(),
  };
}

async function getSeatsLeftByTrainIds(trainIds: string[]) {
  const objectIds = trainIds
    .map(toObjectId)
    .filter((id): id is ObjectId => id !== null);

  if (objectIds.length === 0) {
    return {};
  }

  const rows = await tripCollection.aggregate<{ _id: ObjectId; seatsLeft: number }>([
    { $match: { trainId: { $in: objectIds }, status: "scheduled" } },
    {
      $lookup: {
        from: "tripSeats",
        localField: "_id",
        foreignField: "tripId",
        as: "seats",
      },
    },
    { $unwind: "$seats" },
    { $match: { "seats.status": "available" } },
    { $group: { _id: "$trainId", seatsLeft: { $sum: 1 } } },
  ]).toArray();

  const seatsLeftByTrainId: Record<string, number> = {};

  for (const row of rows) {
    seatsLeftByTrainId[String(row._id)] = row.seatsLeft;
  }

  return seatsLeftByTrainId;
}

async function findOwnedTrainDocument(id: string, userId: string, isAdmin: boolean) {
  const objectId = toObjectId(id);

  if (!objectId) {
    return null;
  }

  const filter = isAdmin
    ? { _id: objectId }
    : { _id: objectId, createdBy: userId };

  return trainCollection.findOne(filter);
}

const loadTrainsForUser = async (userId: string, isAdmin: boolean): Promise<Train[]> => {
  const filter = isAdmin ? {} : { createdBy: userId };
  const documents = await trainCollection.find(filter).sort({ createdAt: -1 }).toArray();
  const seatsLeftByTrainId = await getSeatsLeftByTrainIds(
    documents.map((document) => String(document._id)),
  );

  return documents.map((document) =>
    toTrain(document, seatsLeftByTrainId[String(document._id)] ?? 0),
  );
};

const findTrainByNumber = async (number: string) => {
  return trainCollection.findOne({ number });
};

const getTrainForUser = async (
  id: string,
  userId: string,
  isAdmin: boolean,
): Promise<Train | null> => {
  const document = await findOwnedTrainDocument(id, userId, isAdmin);

  if (!document) {
    return null;
  }

  const seatsLeftByTrainId = await getSeatsLeftByTrainIds([String(document._id)]);

  return toTrain(document, seatsLeftByTrainId[String(document._id)] ?? 0);
};

const createTrain = async (input: CreateTrainInput, userId: string): Promise<Train> => {
  const now = new Date();

  const document: TrainDocument = {
    name: input.name,
    number: input.number,
    origin: input.origin,
    destination: input.destination,
    journeyDate: input.journeyDate,
    departureTime: input.departureTime,
    arrivalTime: input.arrivalTime,
    timezone: "Asia/Dhaka",
    fare: {
      amountMinor: Math.round(input.fareBdt * 100),
      currency: "BDT",
    },
    capacity: 100,
    createdBy: userId,
    createdAt: now,
    updatedAt: now,
  };

  const result = await trainCollection.insertOne(document);

  return toTrain({ ...document, _id: result.insertedId });
};

const updateTrainForUser = async (
  id: string,
  input: CreateTrainInput,
  userId: string,
  isAdmin: boolean,
): Promise<UpdateTrainResult> => {
  const objectId = toObjectId(id);
  const existingTrain = await findOwnedTrainDocument(id, userId, isAdmin);

  if (!objectId || !existingTrain) {
    return { status: "not_found" };
  }

  const duplicate = await trainCollection.findOne({
    number: input.number,
    _id: { $ne: objectId },
  });

  if (duplicate) {
    return { status: "duplicate" };
  }

  await trainCollection.updateOne(
    { _id: objectId },
    {
      $set: {
        name: input.name,
        number: input.number,
        origin: input.origin,
        destination: input.destination,
        journeyDate: input.journeyDate,
        departureTime: input.departureTime,
        arrivalTime: input.arrivalTime,
        fare: {
          amountMinor: Math.round(input.fareBdt * 100),
          currency: "BDT",
        },
        updatedAt: new Date(),
      },
    },
  );

  const updatedTrain = await getTrainForUser(id, userId, isAdmin);

  if (!updatedTrain) {
    return { status: "not_found" };
  }

  return { status: "ok", train: updatedTrain };
};

const deleteTrainForUser = async (
  id: string,
  userId: string,
  isAdmin: boolean,
): Promise<boolean> => {
  const objectId = toObjectId(id);
  const existingTrain = await findOwnedTrainDocument(id, userId, isAdmin);

  if (!objectId || !existingTrain) {
    return false;
  }

  await tripCollection.updateMany(
    { trainId: objectId },
    { $set: { status: "inactive" } },
  );
  await trainCollection.deleteOne({ _id: objectId });

  return true;
};

export default {
  loadTrainsForUser,
  findTrainByNumber,
  getTrainForUser,
  createTrain,
  updateTrainForUser,
  deleteTrainForUser,
};
