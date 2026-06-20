// Client for the Keyring API. Stores the dashboard session (JWT access token +
// refresh token) in localStorage and attaches the access token as a Bearer
// token on dashboard requests.
//
// Same-origin by default: requests go to "/api/..." and are proxied to the
// backend by a Next.js rewrite, so the app lives behind a single URL. Set
// NEXT_PUBLIC_API_URL only to bypass the proxy and call the backend directly.
const BASE = process.env.NEXT_PUBLIC_API_URL || "";
const TOKEN_KEY = "keyring_token";
const REFRESH_KEY = "keyring_refresh";

export const DEMO_EMAIL = process.env.NEXT_PUBLIC_DEMO_EMAIL;
export const DEMO_PASSWORD = process.env.NEXT_PUBLIC_DEMO_PASSWORD;

// ---------------------------------------------------------------------------
// Session storage helpers
// ---------------------------------------------------------------------------

export function getToken() {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(TOKEN_KEY);
}

export function getRefresh() {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(REFRESH_KEY);
}

export function setSession(accessToken: string, refreshToken?: string) {
  window.localStorage.setItem(TOKEN_KEY, accessToken);
  if (refreshToken) window.localStorage.setItem(REFRESH_KEY, refreshToken);
}

export function clearAuth() {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(TOKEN_KEY);
  window.localStorage.removeItem(REFRESH_KEY);
}

export function isAuthed() {
  return !!getToken();
}

// A real backend session (access token present). Kept distinct from isAuthed so
// the contract reads clearly; both mean the same here.
export function hasSession() {
  return !!getToken();
}

// Read the locale chosen via the language toggle. When unset (first visit), we
// omit the header so the backend falls back to the browser's Accept-Language,
// matching the UI's own auto-detection.
function getLocaleCookie(): string | null {
  if (typeof document === "undefined") return null;
  const match = document.cookie.match(/(?:^|;\s*)NEXT_LOCALE=([^;]+)/);
  return match ? decodeURIComponent(match[1]) : null;
}

// ---------------------------------------------------------------------------
// Core JSON request (dashboard / session-authenticated)
// ---------------------------------------------------------------------------

// Auth endpoints that must never trigger a refresh-and-retry (they ARE the
// session flow). Everything else (e.g. /auth/me, /tokens) retries once on 401.
const NO_REFRESH = [
  "/api/auth/login",
  "/api/auth/register",
  "/api/auth/refresh",
  "/api/auth/logout",
];

// Exchange the stored refresh token for a fresh session. Returns true on success.
async function refreshSession(): Promise<boolean> {
  const refreshToken = getRefresh();
  if (!refreshToken) return false;
  try {
    const res = await fetch(`${BASE}/api/auth/refresh`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refreshToken }),
    });
    if (!res.ok) return false;
    const data = await res.json();
    if (data?.accessToken) {
      setSession(data.accessToken, data.refreshToken);
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

async function api<T = unknown>(
  path: string,
  opts: { method?: string; body?: unknown } = {},
  retried = false,
): Promise<T> {
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  const locale = getLocaleCookie();
  if (locale) headers["X-Locale"] = locale;

  const res = await fetch(`${BASE}${path}`, {
    method: opts.method ?? "GET",
    headers,
    body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
  });

  // Access token likely expired: rotate via the refresh token and retry once.
  if (res.status === 401 && !retried && getRefresh() && !NO_REFRESH.some((p) => path.startsWith(p))) {
    if (await refreshSession()) return api<T>(path, opts, true);
  }

  const data = await res.json().catch(() => null);
  if (!res.ok) {
    // Prefer the per-field validation messages when the backend returns them.
    const details = data?.details as { message?: string }[] | undefined;
    const fieldMsg = Array.isArray(details)
      ? details.map((d) => d?.message).filter(Boolean).join(". ")
      : "";
    throw new Error(fieldMsg || data?.error || `Request failed (${res.status})`);
  }
  return data as T;
}

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type Scope = "read:profile" | "read:data" | "write:data";
export type TokenStatus = "active" | "revoked" | "expired";

export interface User {
  id: string;
  email: string;
  name: string;
  createdAt: string;
}

export interface Token {
  id: string;
  name: string;
  prefix: string;
  last4: string;
  masked: string;
  scopes: string[];
  status: TokenStatus;
  expiresAt: string | null;
  lastUsedAt: string | null;
  revokedAt: string | null;
  createdAt: string;
}

export interface AvailableScope {
  scope: string;
  description: string;
}

export interface AuditEvent {
  id: string;
  action: string;
  tokenName: string | null;
  metadata: Record<string, unknown> | null;
  createdAt: string;
}

interface SessionResponse {
  user: User;
  accessToken: string;
  refreshToken: string;
}

// ---------------------------------------------------------------------------
// Auth (dashboard session)
// ---------------------------------------------------------------------------

export async function login(email: string, password: string) {
  const data = await api<SessionResponse>("/api/auth/login", {
    method: "POST",
    body: { email, password },
  });
  setSession(data.accessToken, data.refreshToken);
  return data;
}

export async function register(payload: { name: string; email: string; password: string }) {
  const data = await api<SessionResponse>("/api/auth/register", {
    method: "POST",
    body: payload,
  });
  setSession(data.accessToken, data.refreshToken);
  return data;
}

export async function logout() {
  const refreshToken = getRefresh();
  try {
    await api("/api/auth/logout", { method: "POST", body: { refreshToken } });
  } catch {
    // Best effort: clear the local session regardless of the network result.
  }
  clearAuth();
}

export async function getMe() {
  const data = await api<{ user: User }>("/api/auth/me");
  return data.user;
}

// ---------------------------------------------------------------------------
// Personal Access Tokens
// ---------------------------------------------------------------------------

export async function listTokens() {
  return api<{ tokens: Token[]; availableScopes: AvailableScope[] }>("/api/tokens");
}

export async function createToken(payload: {
  name: string;
  scopes: string[];
  expiresInDays?: number;
}) {
  return api<{ token: Token; plaintext: string }>("/api/tokens", {
    method: "POST",
    body: payload,
  });
}

export async function revokeToken(id: string) {
  return api<{ ok: boolean }>(`/api/tokens/${id}`, { method: "DELETE" });
}

// ---------------------------------------------------------------------------
// Audit log
// ---------------------------------------------------------------------------

export async function getAudit() {
  return api<{ events: AuditEvent[] }>("/api/audit");
}

// ---------------------------------------------------------------------------
// Playground: raw call to the public API with a Personal Access Token.
// Does NOT throw on non-2xx — the playground deliberately surfaces 401/403/429.
// ---------------------------------------------------------------------------

export interface PlaygroundResult {
  status: number;
  ok: boolean;
  headers: { limit: string | null; remaining: string | null; reset: string | null };
  json: unknown;
}

export async function callApi(opts: {
  token: string;
  method: string;
  path: string;
  body?: unknown;
}): Promise<PlaygroundResult> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    Authorization: `Bearer ${opts.token}`,
  };
  const locale = getLocaleCookie();
  if (locale) headers["X-Locale"] = locale;

  const res = await fetch(`${BASE}/api/v1${opts.path}`, {
    method: opts.method,
    headers,
    body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
  });

  const json = await res.json().catch(() => null);
  return {
    status: res.status,
    ok: res.ok,
    headers: {
      limit: res.headers.get("X-RateLimit-Limit"),
      remaining: res.headers.get("X-RateLimit-Remaining"),
      reset: res.headers.get("X-RateLimit-Reset"),
    },
    json,
  };
}
