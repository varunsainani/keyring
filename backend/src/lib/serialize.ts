import type { PersonalAccessToken, User } from "@prisma/client";

export function publicUser(u: User) {
  return { id: u.id, email: u.email, name: u.name, createdAt: u.createdAt };
}

export function tokenStatus(t: PersonalAccessToken): "active" | "revoked" | "expired" {
  if (t.revokedAt) return "revoked";
  if (t.expiresAt && t.expiresAt < new Date()) return "expired";
  return "active";
}

// Token metadata for the dashboard. Never includes the raw token (only a masked
// preview built from the prefix and last 4 chars).
export function publicToken(t: PersonalAccessToken) {
  return {
    id: t.id,
    name: t.name,
    prefix: t.prefix,
    last4: t.last4,
    masked: `${t.prefix}_${"•".repeat(6)}${t.last4}`,
    scopes: t.scopes,
    status: tokenStatus(t),
    expiresAt: t.expiresAt,
    lastUsedAt: t.lastUsedAt,
    revokedAt: t.revokedAt,
    createdAt: t.createdAt,
  };
}
