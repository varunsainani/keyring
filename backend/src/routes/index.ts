import { Router } from "express";
import { requireSession } from "../middleware/session";
import { requireToken } from "../middleware/token-auth";
import { requireScope } from "../middleware/require-scope";
import { rateLimitPerToken } from "../middleware/rate-limit";
import * as auth from "../controllers/authController";
import * as tokens from "../controllers/tokenController";
import * as v1 from "../controllers/v1Controller";
import * as audit from "../controllers/auditController";

const router = Router();

// --- Dashboard (session JWT) ----------------------------------------------
router.post("/auth/register", auth.register);
router.post("/auth/login", auth.login);
router.post("/auth/refresh", auth.refresh);
router.post("/auth/logout", auth.logout);
router.get("/auth/me", requireSession, auth.me);

router.get("/tokens", requireSession, tokens.listTokens);
router.post("/tokens", requireSession, tokens.createToken);
router.delete("/tokens/:id", requireSession, tokens.revokeToken);

router.get("/audit", requireSession, audit.listAudit);

// --- Public API (Personal Access Token + scope + per-token rate limit) -----
const v1r = Router();
v1r.use(requireToken, rateLimitPerToken);
v1r.get("/me", requireScope("read:profile"), v1.v1Me);
v1r.get("/data", requireScope("read:data"), v1.v1ListData);
v1r.post("/data", requireScope("write:data"), v1.v1CreateData);
v1r.delete("/data/:id", requireScope("write:data"), v1.v1DeleteData);
router.use("/v1", v1r);

export default router;
