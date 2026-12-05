import type { Request, Response } from "express";
import bookingService, { HoldError } from "./booking.service.ts";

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
    if (error instanceof HoldError) {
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

export default {
  createHold,
};
