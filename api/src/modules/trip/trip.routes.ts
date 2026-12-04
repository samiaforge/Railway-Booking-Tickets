import { Router } from "express";
import tripController from "./trip.controller.ts";

export const tripRouter = Router();

tripRouter.get("/", tripController.getTrips);
