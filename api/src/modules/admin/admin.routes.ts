import { Router } from "express";
import { requireAuth } from "../../lib/require-auth.ts";
import adminController from "./admin.controller.ts";

export const adminRouter = Router();

adminRouter.get("/dashboard/summary", requireAuth, adminController.getDashboardSummary);
