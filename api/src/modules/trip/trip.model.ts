import { ObjectId } from "mongodb";
import { db } from "../../config/db.ts";

export interface TripDocument {
  _id?: ObjectId;
  trainId: ObjectId;
  origin: string;
  destination: string;
  originStationId: ObjectId;
  destinationStationId: ObjectId;
  journeyDate: string;
  departureAt: Date;
  arrivalAt: Date;
  fare: {
    amountMinor: number;
    currency: "BDT";
  };
  status: "scheduled" | "inactive";
  createdAt: Date;
}

export interface TripSeatDocument {
  _id?: ObjectId;
  tripId: ObjectId;
  seatNumber: number;
  status: "available" | "held" | "booked";
  holdId: ObjectId | null;
  bookingId: ObjectId | null;
  holdExpiresAt: Date | null;
  createdAt: Date;
}

export const tripCollection = db.collection<TripDocument>("trips");
export const tripSeatCollection = db.collection<TripSeatDocument>("tripSeats");
