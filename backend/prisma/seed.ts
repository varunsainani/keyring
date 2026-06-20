import "dotenv/config";
import bcrypt from "bcryptjs";
import prisma from "../src/lib/prisma";
import { generatePat } from "../src/lib/tokens";

const DAY = 86_400_000;

async function main() {
  const passwordHash = await bcrypt.hash("demo1234", 10);
  const user = await prisma.user.upsert({
    where: { email: "demo@keyring.dev" },
    update: { name: "Alex Rivera" },
    create: { email: "demo@keyring.dev", name: "Alex Rivera", passwordHash },
  });

  if ((await prisma.resource.count({ where: { userId: user.id } })) === 0) {
    await prisma.resource.createMany({
      data: [
        { userId: user.id, name: "Production API", value: "https://api.acme.com" },
        { userId: user.id, name: "Payments webhook", value: "https://acme.com/hooks/payments" },
        { userId: user.id, name: "Staging database", value: "postgres://staging.acme.com:5432" },
        { userId: user.id, name: "Assets bucket", value: "s3://acme-assets" },
      ],
    });
  }

  const now = Date.now();
  if ((await prisma.personalAccessToken.count({ where: { userId: user.id } })) === 0) {
    const samples = [
      { name: "CI / CD pipeline", scopes: ["read:data", "write:data"], created: 40, lastUsed: 1 },
      { name: "Analytics reader", scopes: ["read:profile", "read:data"], created: 25, lastUsed: 4 },
      { name: "Mobile app", scopes: ["read:profile"], created: 60, revoked: 10 },
      { name: "Legacy integration", scopes: ["read:data"], created: 120, expired: 3 },
    ];
    for (const s of samples) {
      const { hash, prefix, last4 } = generatePat();
      await prisma.personalAccessToken.create({
        data: {
          userId: user.id,
          name: s.name,
          tokenHash: hash,
          prefix,
          last4,
          scopes: s.scopes,
          createdAt: new Date(now - s.created * DAY),
          lastUsedAt: s.lastUsed ? new Date(now - s.lastUsed * DAY) : null,
          revokedAt: s.revoked ? new Date(now - s.revoked * DAY) : null,
          expiresAt: s.expired ? new Date(now - s.expired * DAY) : null,
        },
      });
    }
  }

  if ((await prisma.auditLog.count({ where: { userId: user.id } })) === 0) {
    const events = [
      { action: "token.created", tokenName: "CI / CD pipeline", ago: 40 },
      { action: "token.created", tokenName: "Analytics reader", ago: 25 },
      { action: "token.used", ago: 4 },
      { action: "auth.login", ago: 3 },
      { action: "token.revoked", tokenName: "Mobile app", ago: 10 },
    ];
    for (const e of events) {
      await prisma.auditLog.create({
        data: {
          userId: user.id,
          action: e.action,
          tokenName: e.tokenName ?? null,
          createdAt: new Date(now - e.ago * DAY),
        },
      });
    }
  }

  console.log("Seed complete. Demo login: demo@keyring.dev / demo1234");
}

main()
  .then(() => prisma.$disconnect())
  .catch((e) => {
    console.error(e);
    return prisma.$disconnect().finally(() => process.exit(1));
  });
