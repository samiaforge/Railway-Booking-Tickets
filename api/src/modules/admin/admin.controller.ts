import type { Request, Response } from "express";
import adminService from "./admin.service.ts";

const getDashboardSummary = async (req: Request, res: Response) => {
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

  const isAllowed = user.roles.some((role) => role === "admin" || role === "operator");
  if (!isAllowed) {
    res.status(403).json({
      error: {
        code: "FORBIDDEN",
        message: "You do not have permission to view the admin dashboard.",
      },
    });
    return;
  }

  try {
    const summary = await adminService.getDashboardSummary();
    res.json({ data: summary });
  } catch (error) {
    console.error("Failed to load dashboard summary", error);
    res.status(500).json({
      error: {
        code: "INTERNAL_ERROR",
        message: "Could not load the dashboard summary.",
      },
    });
  }
};

export default {
  getDashboardSummary,
};
