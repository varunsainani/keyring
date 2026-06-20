import { asyncHandler } from "../lib/async-handler";
import { HttpError } from "../lib/http-error";
import { RATE_LIMIT_PER_MIN } from "../lib/env";
import prisma from "../lib/prisma";

const WINDOW_MS = 60_000;

// Per-token fixed-window rate limiter. Uses a unique (tokenId, windowStart) row
// upserted atomically, so it is correct on stateless serverless without Redis.
export const rateLimitPerToken = asyncHandler(async (req, res, next) => {
  if (!req.pat) return next();

  const now = Date.now();
  const windowStart = new Date(Math.floor(now / WINDOW_MS) * WINDOW_MS);

  const counter = await prisma.rateCounter.upsert({
    where: { tokenId_windowStart: { tokenId: req.pat.id, windowStart } },
    create: { tokenId: req.pat.id, windowStart, count: 1 },
    update: { count: { increment: 1 } },
  });

  const remaining = Math.max(0, RATE_LIMIT_PER_MIN - counter.count);
  const resetSec = Math.ceil((windowStart.getTime() + WINDOW_MS - now) / 1000);
  res.setHeader("X-RateLimit-Limit", String(RATE_LIMIT_PER_MIN));
  res.setHeader("X-RateLimit-Remaining", String(remaining));
  res.setHeader("X-RateLimit-Reset", String(resetSec));

  if (counter.count > RATE_LIMIT_PER_MIN) {
    res.setHeader("Retry-After", String(resetSec));
    throw new HttpError(429, "errors.rate.limited", {
      vars: { seconds: resetSec },
      details: { retryAfter: resetSec },
    });
  }
  next();
});
