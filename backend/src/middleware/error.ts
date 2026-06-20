import type { Request, Response, NextFunction } from "express";
import { ZodError } from "zod";
import { HttpError } from "../lib/http-error";
import { t, zodIssueMessage, DEFAULT_LOCALE } from "../i18n";

// eslint-disable-next-line @typescript-eslint/no-unused-vars
export function errorHandler(err: unknown, req: Request, res: Response, _next: NextFunction) {
  const locale = req.locale || DEFAULT_LOCALE;

  if (err instanceof ZodError) {
    return res.status(400).json({
      error: t(locale, "errors.common.invalidInput"),
      details: err.issues.map((i) => ({
        path: i.path.join("."),
        message: zodIssueMessage(i, locale),
      })),
    });
  }
  if (err instanceof HttpError) {
    const body: Record<string, unknown> = { error: t(locale, err.publicMessage, err.vars) };
    if (err.details) body.details = err.details;
    return res.status(err.status).json(body);
  }
  console.error(err);
  return res.status(500).json({ error: t(locale, "errors.common.internalServerError") });
}
