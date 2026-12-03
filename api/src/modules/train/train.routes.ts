import { Router } from "express";
import { requireAuth, requireRole } from "../../lib/require-auth.ts";
import trainController from "./train.controller.ts";

export const trainRouter = Router();

trainRouter.get(
  "/",
  requireAuth,
  requireRole(["operator", "admin"]),
  trainController.getAllTrains,
);

trainRouter.post(
  "/",
  requireAuth,
  requireRole(["operator", "admin"]),
  trainController.createTrain,
);

trainRouter.get(
  "/:id",
  requireAuth,
  requireRole(["operator", "admin"]),
  trainController.getTrain,
);

trainRouter.put(
  "/:id",
  requireAuth,
  requireRole(["operator", "admin"]),
  trainController.updateTrain,
);

trainRouter.delete(
  "/:id",
  requireAuth,
  requireRole(["operator", "admin"]),
  trainController.deleteTrain,
);
