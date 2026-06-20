import { asyncHandler } from "../lib/async-handler";
import prisma from "../lib/prisma";

export const listAudit = asyncHandler(async (req, res) => {
  const take = Math.min(100, Math.max(1, Number(req.query.limit) || 50));
  const events = await prisma.auditLog.findMany({
    where: { userId: req.userId },
    orderBy: { createdAt: "desc" },
    take,
  });
  res.json({
    events: events.map((e) => ({
      id: e.id,
      action: e.action,
      tokenName: e.tokenName,
      metadata: e.metadata,
      createdAt: e.createdAt,
    })),
  });
});
