import type { Request, Response } from "express";
import tripService from "./trip.service.ts";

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

export default {
  getTrips,
};
