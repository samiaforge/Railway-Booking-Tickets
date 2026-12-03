import { ObjectId } from "mongodb";
import { db } from "../../config/db.ts";

// API-facing shape: IDs and dates are strings so the response is JSON-safe.
export interface Train {
  _id: string;
  name: string;
  number: string;
  origin: string;
  destination: string;
  journeyDate: string;
  departureTime: string;
  arrivalTime: string;
  timezone: "Asia/Dhaka";
  fare: {
    amountMinor: number;
    currency: "BDT";
  };
  capacity: 100;
  // Available seats across this train's scheduled trips.
  seatsLeft: number;
  // Better Auth user ID of the operator or admin who created the train.
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

// MongoDB storage shape.
export interface TrainDocument {
  _id?: ObjectId;
  name: string;
  number: string;
  origin: string;
  destination: string;
  // Optional only for legacy documents created before train dates were stored.
  journeyDate?: string;
  departureTime: string;
  arrivalTime: string;
  timezone: "Asia/Dhaka";
  fare: {
    amountMinor: number;
    currency: "BDT";
  };
  capacity: 100;
  // Optional because older seed documents were created before train ownership.
  createdBy?: string;
  createdAt: Date;
  updatedAt: Date;
}

export const trainCollection = db.collection<TrainDocument>("trains");
