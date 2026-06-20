import { sha256 } from "../lib/tokens";
import { HttpError } from "../lib/http-error";
import { asyncHandler } from "../lib/async-handler";
import prisma from "../lib/prisma";

// Public API guard: validates a Personal Access Token (Bearer). Looks the token
// up by SHA-256 hash, rejects revoked/expired tokens, and attaches scopes.
export const requireToken = asyncHandler(async (req, _res, next) => {
  const header = req.headers.authorization || "";
  const raw = header.startsWith("Bearer ") ? header.slice(7).trim() : null;
  if (!raw) throw new HttpError(401, "errors.token.missing");

  const pat = await prisma.personalAccessToken.findUnique({ where: { tokenHash: sha256(raw) } });
  if (!pat) throw new HttpError(401, "errors.token.invalid");
  if (pat.revokedAt) throw new HttpError(401, "errors.token.revoked");
  if (pat.expiresAt && pat.expiresAt < new Date()) throw new HttpError(401, "errors.token.expired");

  req.pat = { id: pat.id, userId: pat.userId, scopes: pat.scopes };

  // Throttled lastUsedAt bump (best effort, never blocks the request).
  if (!pat.lastUsedAt || Date.now() - pat.lastUsedAt.getTime() > 60_000) {
    prisma.personalAccessToken
      .update({ where: { id: pat.id }, data: { lastUsedAt: new Date() } })
      .catch(() => {});
  }
  next();
});
