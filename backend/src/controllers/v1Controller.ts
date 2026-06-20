import { z } from "zod";
import prisma from "../lib/prisma";
import { HttpError } from "../lib/http-error";
import { asyncHandler } from "../lib/async-handler";
import { publicUser } from "../lib/serialize";
import { logAudit } from "../lib/audit";

// Public API, authenticated by Personal Access Token. Each handler runs behind
// requireToken + requireScope, so req.pat is always present here.

export const v1Me = asyncHandler(async (req, res) => {
  const user = await prisma.user.findUnique({ where: { id: req.pat!.userId } });
  if (!user) throw new HttpError(404, "errors.common.userNotFound");
  res.json({ data: publicUser(user) });
});

export const v1ListData = asyncHandler(async (req, res) => {
  const resources = await prisma.resource.findMany({
    where: { userId: req.pat!.userId },
    orderBy: { createdAt: "desc" },
  });
  res.json({ data: resources });
});

const createResourceSchema = z.object({
  name: z.string().min(1, "validation.common.required"),
  value: z.string().min(1, "validation.common.required"),
});

export const v1CreateData = asyncHandler(async (req, res) => {
  const { name, value } = createResourceSchema.parse(req.body);
  const resource = await prisma.resource.create({ data: { userId: req.pat!.userId, name, value } });
  await logAudit({ userId: req.pat!.userId, action: "token.used", metadata: { method: "POST", path: "/v1/data" } });
  res.status(201).json({ data: resource });
});

export const v1DeleteData = asyncHandler(async (req, res) => {
  const existing = await prisma.resource.findFirst({
    where: { id: req.params.id, userId: req.pat!.userId },
  });
  if (!existing) throw new HttpError(404, "errors.resource.notFound");
  await prisma.resource.delete({ where: { id: existing.id } });
  res.json({ ok: true });
});
