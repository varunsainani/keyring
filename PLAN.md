# Keyring — Plan (Project 3)

A standalone, self-explanatory demo of **production-grade API token authentication**:
users sign in to a dashboard, mint scoped **Personal Access Tokens (PATs)**, use them as
Bearer tokens against a documented REST API, and see every action audited and rate-limited.
Fully multilingual (EN/ES/PT), genuinely full-stack, deployed live behind one URL.

Proves to clients: API security architecture, production auth patterns, clean documented
code. (Brief said Railway; using the established all-Vercel + Neon toolkit instead.)

---

## 1. Architecture
- Monorepo `keyring/` (git root) → `backend/` (Express + TS + Prisma) + `frontend/`
  (Next.js + TS + Tailwind).
- DB: Neon Postgres. Host: Vercel (both serverless). Single URL: frontend proxies
  `/api/*` → backend.
- Two token systems, kept distinct:
  - **Session JWT** — for the human using the dashboard (login → manage tokens).
  - **Personal Access Tokens** — what developers use to call the public API.

## 2. Data model (Prisma)
- `User` (id, email, name, passwordHash, role, createdAt).
- `PersonalAccessToken` (id, userId, name, tokenHash, prefix, last4, scopes String[],
  expiresAt?, lastUsedAt?, revokedAt?, createdAt). Raw token NEVER stored.
- `AuditLog` (id, userId, action, tokenId?, ip?, metadata Json?, createdAt) — token.created,
  token.revoked, token.used (sampled), auth.login, auth.register.
- `RateCounter` (tokenId, windowStart, count) or per-token fixed-window counter — DB-based
  so it works on stateless serverless.

## 3. Backend (Node + Express + TypeScript + Prisma)
- **Auth (dashboard):** register/login, bcrypt password hashing, JWT access + refresh
  (rotation), `/auth/me`. Zod validation.
- **PAT lifecycle:**
  - Create: generate `kr_<32+ random bytes base62>`; return the raw token **once**; store
    SHA-256 hash + prefix + last4. Inputs: name, scopes[], optional expiry. Audit it.
  - List: metadata only (name, scope chips, `kr_••••last4`, created, lastUsed, expires,
    status). Never returns the raw token again.
  - Revoke: set revokedAt. Audit it.
- **Token auth middleware:** parse `Authorization: Bearer kr_...`, SHA-256, constant-time
  lookup by hash, reject if missing/revoked/expired, attach `{tokenId, userId, scopes}`,
  bump lastUsedAt (throttled).
- **Scope guard:** `requireScope("read:data")` → 403 (localized) when the token lacks it.
- **Demo protected API `/api/v1/*`** (so the token visibly *does* something):
  - `GET /v1/me` (scope `read:profile`) → the token owner's profile.
  - `GET /v1/data` (scope `read:data`) → sample resources.
  - `POST /v1/data` (scope `write:data`) → create a resource.
  - `DELETE /v1/data/:id` (scope `write:data`).
- **Rate limiting per token:** fixed-window counter in Postgres (e.g. 60 req/min); returns
  429 + `X-RateLimit-Limit/Remaining/Reset` headers (localized message).
- **OpenAPI / Swagger:** spec generated from Zod (`@asteasolutions/zod-to-openapi`), served
  as Swagger UI at `/docs` + raw JSON at `/openapi.json`.
- **i18n:** localized error/validation/rate-limit messages EN/ES/PT via `X-Locale` header
  (Accept-Language fallback) — reuse the Vantage backend i18n pattern (catalogs + middleware
  + zod error map).
- **Security:** helmet, CORS, Zod input validation, hashed tokens, ownership checks (a user
  can only see/revoke their own tokens — guard against IDOR).

## 4. Frontend (Next.js + TS + Tailwind, i18n EN/ES/PT)
- **Auth pages** (login/register) with language toggle (auto-detect + switcher, on public
  pages too).
- **Dashboard:**
  - **Tokens** list (name, scope chips, masked token, created, last used, expiry, status)
    with **Revoke**.
  - **Create token** modal: name, scope checkboxes, expiry select → on success reveal the
    raw token **once** with a copy button + "you won't see this again" warning.
  - **API Playground / "Try it":** paste a token, choose an endpoint + scope, send, and see
    the live JSON response — including 401 / 403 (missing scope) / 429 (rate limited). Makes
    the whole thing instantly understandable to any developer.
  - **Audit log** view (filterable by action).
  - **API docs** link (Swagger UI).
- Locale-aware date formatting, light/dark, responsive. Everything wired to the live
  backend — no dead buttons.
- Demo account: one-click real login into a seeded account with sample tokens + audit
  history.

## 5. Deployment (Vercel + Neon)
- Neon DB; Prisma migrate + seed (demo user, a few sample tokens with varied scopes/expiry,
  audit history, sample resources).
- Deploy both via Vercel CLI with the token; **persist env vars on the projects**
  (`DATABASE_URL`, `JWT_ACCESS_SECRET`, app URL; frontend demo creds, no `NEXT_PUBLIC_API_URL`).
- Single URL via `/api` proxy. Smoke-test a DB endpoint after deploy.

## 6. Verification (final phase — multi-perspective audit)
Dynamic Workflow / parallel agents, each a distinct lens, then fix + re-verify:
- **Security:** token hashing (no raw token stored/returned twice), scope enforcement on
  every protected route, ownership/IDOR on token endpoints, rate-limit cannot be bypassed,
  expired/revoked tokens rejected, no secret leakage in responses/logs.
- **i18n:** EN/ES/PT key parity, no hardcoded strings, backend errors localized via X-Locale.
- **Functional:** every button/flow works; create→reveal-once→list→revoke; playground hits
  real endpoints; docs match actual routes; CRUD persists.
- **Build/types/lint** clean; **live smoke tests** in all 3 languages.
- **Adversarial bug-find** pass → fix findings → re-verify.

## 7. Phases (turn into the task list on "start")
1. Scaffold monorepo (backend TS + Prisma schema; frontend Next + Tailwind + design system).
2. Backend: auth + PAT lifecycle + token middleware + scopes + demo v1 API.
3. Backend: rate limiting + audit + OpenAPI/Swagger + i18n (EN/ES/PT).
4. Frontend: auth + dashboard (tokens, create/reveal, revoke) + audit + playground + i18n + toggle.
5. Wire frontend to live API; seed rich demo data; single-URL proxy.
6. Deploy both to Vercel + Neon (persist env vars); live smoke test.
7. Multi-perspective audit (security/i18n/functional/adversarial) → fix → re-verify.
8. Screenshots (PT, HD 16:9, light + dark) for the Workana listing.

## What I need from you
- Create an empty GitHub repo named **`keyring`** under `varunsainani` (no README/license
  needed). I'll init + push locally and deploy via the Vercel CLI with the token.
- Then say **"start"** and I'll build per the phases above.

(Prefer a different name? "TokenForge", "Keystone", "Sentinel" are alternatives — tell me and
I'll rename the folder/repo.)
