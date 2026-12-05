import { Router } from "express";
import { requireAuth } from "../../lib/require-auth.ts";
import bookingController from "./booking.controller.ts";

export const bookingRouter = Router();

bookingRouter.post("/hold", requireAuth, bookingController.createHold);
bookingRouter.get("/:bookingId", requireAuth, bookingController.getBooking);
