import type { Request, Response } from "express";
import bookingService, { BookingError } from "./booking.service.ts";

function readId(value: string | string[]) {
  return Array.isArray(value) ? (value[0] ?? "") : value;
}

const createHold = async (req: Request, res: Response) => {
  const user = req.authUser;
  if (!user) {
    res.status(401).json({
      error: {
        code: "UNAUTHORIZED",
        message: "Authentication is required.",
      },
    });
    return;
  }

  try {
    const result = await bookingService.createHold(user.id, req.body);
    res.status(201).json(result);
  } catch (error) {
    if (error instanceof BookingError) {
      res.status(error.status).json({
        error: {
          code: error.code,
          message: error.message,
        },
      });
      return;
    }

    console.error("Failed to create hold", error);
    res.status(500).json({
      error: {
        code: "INTERNAL_ERROR",
        message: "Could not create the seat hold.",
      },
    });
  }
};

const getBooking = async (req: Request, res: Response) => {
  const user = req.authUser;
  if (!user) {
    res.status(401).json({
      error: {
        code: "UNAUTHORIZED",
        message: "Authentication is required.",
      },
    });
    return;
  }

  try {
    const result = await bookingService.getBookingById(
      user.id,
      user.roles,
      readId(req.params.bookingId),
    );
    res.json(result);
  } catch (error) {
    if (error instanceof BookingError) {
      res.status(error.status).json({
        error: {
          code: error.code,
          message: error.message,
        },
      });
      return;
    }

    console.error("Failed to load booking", error);
    res.status(500).json({
      error: {
        code: "INTERNAL_ERROR",
        message: "Could not load the booking.",
      },
    });
  }
};

const listBookings = async (req: Request, res: Response) => {
  const user = req.authUser;
  if (!user) {
    res.status(401).json({
      error: {
        code: "UNAUTHORIZED",
        message: "Authentication is required.",
      },
    });
    return;
  }

  const tripId = typeof req.query.tripId === "string" ? req.query.tripId : undefined;
  const page = typeof req.query.page === "string" ? Number.parseInt(req.query.page, 10) : undefined;
  const pageSize =
    typeof req.query.pageSize === "string" ? Number.parseInt(req.query.pageSize, 10) : undefined;

  try {
    const result = await bookingService.listBookings(user.id, user.roles, {
      tripId,
      page,
      pageSize,
    });
    res.json(result);
  } catch (error) {
    if (error instanceof BookingError) {
      res.status(error.status).json({
        error: {
          code: error.code,
          message: error.message,
        },
      });
      return;
    }

    console.error("Failed to load bookings", error);
    res.status(500).json({
      error: {
        code: "INTERNAL_ERROR",
        message: "Could not load bookings.",
      },
    });
  }
};

export default {
  createHold,
  getBooking,
  listBookings,
};
