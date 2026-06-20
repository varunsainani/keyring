import crypto from "crypto";
import jwt, { type SignOptions } from "jsonwebtoken";
import { JWT_ACCESS_SECRET, ACCESS_TOKEN_TTL } from "./env";

export const PAT_PREFIX = "kr_live";

export interface AccessPayload {
  sub: string;
}

// --- Dashboard session (JWT access + opaque refresh) -----------------------

export function signAccessToken(user: { id: string }): string {
  return jwt.sign({ sub: user.id }, JWT_ACCESS_SECRET, { expiresIn: ACCESS_TOKEN_TTL } as SignOptions);
}

export function verifyAccessToken(token: string): AccessPayload {
  return jwt.verify(token, JWT_ACCESS_SECRET) as AccessPayload;
}

export function generateRefreshToken() {
  const raw = crypto.randomBytes(40).toString("hex");
  return {
    raw,
    hash: sha256(raw),
    expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
  };
}

// --- Personal Access Tokens ------------------------------------------------

export function sha256(value: string): string {
  return crypto.createHash("sha256").update(value).digest("hex");
}

// kr_live_<base62 of 32 random bytes>. The raw value is shown to the user once;
// only the hash, prefix, and last 4 chars are persisted.
export function generatePat() {
  const random = base62(crypto.randomBytes(32));
  const raw = `${PAT_PREFIX}_${random}`;
  return { raw, hash: sha256(raw), prefix: PAT_PREFIX, last4: raw.slice(-4) };
}

function base62(buf: Buffer): string {
  const alphabet = "0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ";
  let num = BigInt("0x" + buf.toString("hex"));
  const base = 62n;
  let out = "";
  while (num > 0n) {
    out = alphabet[Number(num % base)] + out;
    num /= base;
  }
  // Fixed width (43 base62 chars hold 32 bytes) so every minted token has the
  // same shape regardless of leading zero bytes.
  return out.padStart(43, alphabet[0]);
}
