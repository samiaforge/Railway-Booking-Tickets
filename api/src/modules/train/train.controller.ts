import type { Request, Response } from "express";
import { MongoServerError } from "mongodb";
import trainService, { type CreateTrainInput } from "./train.service.ts";

type ValidationResult =
  | { input: CreateTrainInput }
  | { message: string };

function readText(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

function readFareBdt(value: unknown) {
  if (typeof value === "number") {
    return value;
  }

  if (typeof value === "string" && value.trim() !== "") {
    return Number(value);
  }

  return Number.NaN;
}

function isTime(value: string) {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
}

function isJourneyDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function readId(value: string | string[]) {
  return Array.isArray(value) ? (value[0] ?? "") : value;
}

export function validateTrainInput(body: unknown): ValidationResult {
  const data = typeof body === "object" && body !== null ? (body as Record<string, unknown>) : {};

  const name = readText(data.name);
  const number = readText(data.number);
  const origin = readText(data.origin);
  const destination = readText(data.destination);
  const journeyDate = readText(data.journeyDate);
  const departureTime = readText(data.departureTime);
  const arrivalTime = readText(data.arrivalTime);
  const fareBdt = readFareBdt(data.fareBdt);

  if (!name) {
    return { message: "Train name is required." };
  }

  if (!number) {
    return { message: "Train number is required." };
  }

  if (!origin) {
    return { message: "Origin is required." };
  }

  if (!destination) {
    return { message: "Destination is required." };
  }

  if (!isJourneyDate(journeyDate)) {
    return { message: "Journey date must use YYYY-MM-DD format." };
  }

  if (!isTime(departureTime)) {
    return { message: "Departure time must use HH:mm format." };
  }

  if (!isTime(arrivalTime)) {
    return { message: "Arrival time must use HH:mm format." };
  }

  if (!Number.isFinite(fareBdt) || fareBdt <= 0) {
    return { message: "Fare must be a positive amount in BDT." };
  }

  const fareAmountMinor = Math.round(fareBdt * 100);

  if (Math.abs(fareAmountMinor / 100 - fareBdt) > 0.000001) {
    return { message: "Fare can have at most two decimal places." };
  }

  return {
    input: {
      name,
      number,
      origin,
      destination,
      journeyDate,
      departureTime,
      arrivalTime,
      fareBdt,
    },
  };
}

const getAllTrains = async (req: Request, res: Response) => {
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
    const trains = await trainService.loadTrainsForUser(user.id, user.roles.includes("admin"));
    res.json({ data: trains });
  } catch (error) {
    console.error("Failed to load trains", error);
    res.status(500).json({
      error: {
        code: "INTERNAL_ERROR",
        message: "Could not load trains.",
      },
    });
  }
};

const createTrain = async (req: Request, res: Response) => {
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

  const validation = validateTrainInput(req.body);

  if ("message" in validation) {
    res.status(400).json({
      error: {
        code: "VALIDATION_ERROR",
        message: validation.message,
      },
    });
    return;
  }

  try {
    const existingTrain = await trainService.findTrainByNumber(validation.input.number);

    if (existingTrain) {
      res.status(409).json({
        error: {
          code: "DUPLICATE_TRAIN",
          message: "A train with this number already exists.",
        },
      });
      return;
    }

    const train = await trainService.createTrain(validation.input, user.id);
    res.status(201).json({ data: train });
  } catch (error) {
    if (error instanceof MongoServerError && error.code === 11000) {
      res.status(409).json({
        error: {
          code: "DUPLICATE_TRAIN",
          message: "A train with this number already exists.",
        },
      });
      return;
    }

    console.error("Failed to create train", error);
    res.status(500).json({
      error: {
        code: "INTERNAL_ERROR",
        message: "Could not save the train.",
      },
    });
  }
};

const getTrain = async (req: Request, res: Response) => {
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
    const train = await trainService.getTrainForUser(
      readId(req.params.id),
      user.id,
      user.roles.includes("admin"),
    );

    if (!train) {
      res.status(404).json({
        error: {
          code: "NOT_FOUND",
          message: "Train not found.",
        },
      });
      return;
    }

    res.json({ data: train });
  } catch (error) {
    console.error("Failed to load train", error);
    res.status(500).json({
      error: {
        code: "INTERNAL_ERROR",
        message: "Could not load the train.",
      },
    });
  }
};

const updateTrain = async (req: Request, res: Response) => {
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

  const validation = validateTrainInput(req.body);

  if ("message" in validation) {
    res.status(400).json({
      error: {
        code: "VALIDATION_ERROR",
        message: validation.message,
      },
    });
    return;
  }

  try {
    const result = await trainService.updateTrainForUser(
      readId(req.params.id),
      validation.input,
      user.id,
      user.roles.includes("admin"),
    );

    if (result.status === "not_found") {
      res.status(404).json({
        error: {
          code: "NOT_FOUND",
          message: "Train not found.",
        },
      });
      return;
    }

    if (result.status === "duplicate") {
      res.status(409).json({
        error: {
          code: "DUPLICATE_TRAIN",
          message: "A train with this number already exists.",
        },
      });
      return;
    }

    res.json({ data: result.train });
  } catch (error) {
    if (error instanceof MongoServerError && error.code === 11000) {
      res.status(409).json({
        error: {
          code: "DUPLICATE_TRAIN",
          message: "A train with this number already exists.",
        },
      });
      return;
    }

    console.error("Failed to update train", error);
    res.status(500).json({
      error: {
        code: "INTERNAL_ERROR",
        message: "Could not update the train.",
      },
    });
  }
};

const deleteTrain = async (req: Request, res: Response) => {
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
    const deleted = await trainService.deleteTrainForUser(
      readId(req.params.id),
      user.id,
      user.roles.includes("admin"),
    );

    if (!deleted) {
      res.status(404).json({
        error: {
          code: "NOT_FOUND",
          message: "Train not found.",
        },
      });
      return;
    }

    res.json({ data: { id: readId(req.params.id) } });
  } catch (error) {
    console.error("Failed to delete train", error);
    res.status(500).json({
      error: {
        code: "INTERNAL_ERROR",
        message: "Could not delete the train.",
      },
    });
  }
};

export default {
  getAllTrains,
  getTrain,
  createTrain,
  updateTrain,
  deleteTrain,
};
