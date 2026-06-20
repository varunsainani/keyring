# Keyring

A production-style demo of API authentication with **Personal Access Tokens**.
Sign in to the dashboard, mint scoped tokens, and call a documented REST API with
`Authorization: Bearer kr_live_...`. Every action is audited and rate limited.

Multilingual (English, Spanish, Portuguese), served from a single URL.

## Features
- Personal Access Tokens with custom scopes and optional expiry
- Token shown only once on creation, stored only as a SHA-256 hash
- Token list with status (active / expired / revoked) and revocation
- Scope-based endpoint protection and Bearer-token middleware
- Per-token rate limiting (`X-RateLimit-*` headers)
- Audit log for token creation, revocation, and use
- OpenAPI / Swagger docs at `/docs`
- API Playground to try tokens against live endpoints (200 / 401 / 403 / 429)
- Localized error messages via an `X-Locale` header

## Stack
- **Backend**: Node.js + Express + TypeScript, Prisma + PostgreSQL, JWT session,
  bcrypt password hashing
- **Frontend**: Next.js + TypeScript + Tailwind, next-intl
- **Hosting**: Vercel (frontend + serverless backend) + Neon Postgres

## Layout
- `backend/` — Express API (`/api/*`, public API at `/api/v1/*`, docs at `/docs`)
- `frontend/` — Next.js dashboard (proxies `/api` to the backend)

## Local development
```bash
# backend
cd backend && cp .env.example .env   # set DATABASE_URL + JWT_ACCESS_SECRET
npm install && npm run prisma:push && npm run seed && npm run dev

# frontend (new terminal)
cd frontend && npm install && npm run dev
```

Demo account: `demo@keyring.dev` / `demo1234`
