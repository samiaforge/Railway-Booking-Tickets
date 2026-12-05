import type { Request, Response } from "express";
import tripService from "./trip.service.ts";

function readId(value: string | string[]) {
  return Array.isArray(value) ? (value[0] ?? "") : value;
}

const getTrips = async (_req: Request, res: Response) => {
  try {
    const trips = await tripService.listUpcomingTrips();
    res.json({ data: trips });
  } catch (error) {
    console.error("Failed to load upcoming trips", error);
    res.status(500).json({
      error: {
        code: "INTERNAL_ERROR",
        message: "Could not load trips.",
      },
    });
  }
};

const getTrip = async (req: Request, res: Response) => {
  try {
    const trip = await tripService.getTripById(readId(req.params.id));

    if (!trip) {
      res.status(404).json({
        error: {
          code: "TRIP_NOT_FOUND",
          message: "Trip not found.",
        },
      });
      return;
    }

    res.json({ data: trip });
  } catch (error) {
    console.error("Failed to load trip", error);
    res.status(500).json({
      error: {
        code: "INTERNAL_ERROR",
        message: "Could not load the trip.",
      },
    });
  }
};

const getTripSeats = async (req: Request, res: Response) => {
  try {
    const seats = await tripService.getTripSeats(readId(req.params.tripId));

    if (!seats) {
      res.status(404).json({
        error: {
          code: "TRIP_NOT_FOUND",
          message: "Trip not found.",
        },
      });
      return;
    }

    res.json(seats);
  } catch (error) {
    console.error("Failed to load trip seats", error);
    res.status(500).json({
      error: {
        code: "INTERNAL_ERROR",
        message: "Could not load seats.",
      },
    });
  }
};

export default {
  getTrips,
  getTrip,
  getTripSeats,
};
