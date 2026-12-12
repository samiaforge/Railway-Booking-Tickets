import type { NextFunction, Request, Response } from "express";
import { auth } from "./auth.ts";

export type AuthUser = {
  id: string;
  roles: string[];
};

declare global {
  namespace Express {
    interface Request {
      authUser?: AuthUser;
    }
  }
}

function getBearerToken(header: string | undefined) {
  if (!header || !header.startsWith("Bearer ")) {
    return null;
  }

  const token = header.slice("Bearer ".length).trim();
  return token || null;
}

function normalizeRoles(role: unknown) {
  if (Array.isArray(role)) {
    return role.filter((item): item is string => typeof item === "string").map((item) => item.trim());
  }

  if (typeof role === "string") {
    return role.split(",").map((item) => item.trim()).filter(Boolean);
  }

  return [];
}

export async function requireAuth(req: Request, res: Response, next: NextFunction) {
  const token = getBearerToken(req.headers.authorization);

  if (!token) {
    console.warn("[auth] missing bearer token", { method: req.method, path: req.originalUrl, hasAuthHeader: Boolean(req.headers.authorization) });
    res.status(401).json({
      error: {
        code: "UNAUTHORIZED",
        message: "A valid Bearer token is required.",
      },
    });
    return;
  }

  try {
    const result = await auth.api.verifyJWT({ body: { token } });
    const payload = result.payload;

    if (!payload?.sub) {
      console.warn("[auth] token payload missing sub", { method: req.method, path: req.originalUrl });
      res.status(401).json({
        error: {
          code: "UNAUTHORIZED",
          message: "The token is invalid or has expired.",
        },
      });
      return;
    }

    req.authUser = {
      id: payload.sub,
      roles: normalizeRoles(payload.role),
    };

    next();
  } catch (error) {
    console.error("[auth] token verification failed", { method: req.method, path: req.originalUrl, message: error instanceof Error ? error.message : String(error) });
    res.status(401).json({
      error: {
        code: "UNAUTHORIZED",
        message: "The token is invalid or has expired.",
      },
    });
  }
}

export function requireRole(allowedRoles: string[]) {
  return (req: Request, res: Response, next: NextFunction) => {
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

    const isAllowed = user.roles.some((role) => allowedRoles.includes(role));

    if (!isAllowed) {
      res.status(403).json({
        error: {
          code: "FORBIDDEN",
          message: "You do not have permission to perform this action.",
        },
      });
      return;
    }

    next();
  };
}
