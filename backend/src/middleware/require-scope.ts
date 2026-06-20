import type { Request, Response, NextFunction } from "express";
import { HttpError } from "../lib/http-error";
import type { Scope } from "../lib/scopes";

// Rejects the request unless the authenticating token carries the given scope.
export function requireScope(scope: Scope) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.pat || !req.pat.scopes.includes(scope)) {
      throw new HttpError(403, "errors.token.missingScope", { vars: { scope } });
    }
    next();
  };
}
