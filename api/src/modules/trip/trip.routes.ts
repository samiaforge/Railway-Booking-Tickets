import { Router } from "express";
import tripController from "./trip.controller.ts";

export const tripRouter = Router();

tripRouter.get("/", tripController.getTrips);
tripRouter.get("/:id", tripController.getTrip);
tripRouter.get("/:tripId/seats", tripController.getTripSeats);
