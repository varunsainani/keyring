import type { Request, Response, NextFunction } from "express";
import { verifyAccessToken } from "../lib/tokens";
import { HttpError } from "../lib/http-error";

// Dashboard session guard: requires a valid JWT access token (Bearer).
export function requireSession(req: Request, _res: Response, next: NextFunction) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;
  if (!token) throw new HttpError(401, "errors.auth.authRequired");
  try {
    req.userId = verifyAccessToken(token).sub;
    next();
  } catch {
    throw new HttpError(401, "errors.auth.invalidSession");
  }
}
