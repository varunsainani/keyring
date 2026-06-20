import { z } from "zod";
import prisma from "../lib/prisma";
import { HttpError } from "../lib/http-error";
import { asyncHandler } from "../lib/async-handler";
import { logAudit } from "../lib/audit";
import { publicToken } from "../lib/serialize";
import { generatePat } from "../lib/tokens";
import { SCOPES, SCOPE_DESCRIPTIONS, isScope } from "../lib/scopes";

const createSchema = z.object({
  name: z.string().min(1, "validation.token.nameRequired"),
  scopes: z
    .array(z.string())
    .min(1, "validation.token.scopesRequired")
    .refine((arr) => arr.every(isScope), { message: "validation.common.invalidScope" }),
  expiresInDays: z.number().int().positive().max(365).optional(),
});

export const listTokens = asyncHandler(async (req, res) => {
  const tokens = await prisma.personalAccessToken.findMany({
    where: { userId: req.userId },
    orderBy: { createdAt: "desc" },
  });
  res.json({
    tokens: tokens.map(publicToken),
    availableScopes: SCOPES.map((s) => ({ scope: s, description: SCOPE_DESCRIPTIONS[s] })),
  });
});

export const createToken = asyncHandler(async (req, res) => {
  const { name, scopes, expiresInDays } = createSchema.parse(req.body);
  const { raw, hash, prefix, last4 } = generatePat();
  const expiresAt = expiresInDays ? new Date(Date.now() + expiresInDays * 86_400_000) : null;
  const token = await prisma.personalAccessToken.create({
    data: { userId: req.userId!, name, tokenHash: hash, prefix, last4, scopes, expiresAt },
  });
  await logAudit({ userId: req.userId, action: "token.created", tokenName: name, ip: req.ip, metadata: { scopes } });
  // The plaintext token is returned exactly once, here.
  res.status(201).json({ token: publicToken(token), plaintext: raw });
});

export const revokeToken = asyncHandler(async (req, res) => {
  const token = await prisma.personalAccessToken.findFirst({
    where: { id: req.params.id, userId: req.userId },
  });
  if (!token) throw new HttpError(404, "errors.token.notFound");
  if (!token.revokedAt) {
    await prisma.personalAccessToken.update({ where: { id: token.id }, data: { revokedAt: new Date() } });
    await logAudit({ userId: req.userId, action: "token.revoked", tokenName: token.name, ip: req.ip });
  }
  res.json({ ok: true });
});
