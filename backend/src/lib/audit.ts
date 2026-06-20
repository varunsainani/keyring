import prisma from "./prisma";

// Best-effort audit logging: never let an audit write break the main request.
export async function logAudit(entry: {
  userId?: string | null;
  action: string;
  tokenName?: string | null;
  ip?: string | null;
  metadata?: Record<string, unknown>;
}) {
  try {
    await prisma.auditLog.create({
      data: {
        userId: entry.userId ?? null,
        action: entry.action,
        tokenName: entry.tokenName ?? null,
        ip: entry.ip ?? null,
        metadata: entry.metadata as never,
      },
    });
  } catch (err) {
    console.error("audit log failed:", (err as Error).message);
  }
}
