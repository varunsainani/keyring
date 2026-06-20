// The fixed set of scopes a Personal Access Token can grant. Each maps to a
// capability on the public API. Keep this list and the OpenAPI doc in sync.
export const SCOPES = ["read:profile", "read:data", "write:data"] as const;
export type Scope = (typeof SCOPES)[number];

export function isScope(value: string): value is Scope {
  return (SCOPES as readonly string[]).includes(value);
}

// Human-friendly descriptions (English source; the UI translates its own copy).
export const SCOPE_DESCRIPTIONS: Record<Scope, string> = {
  "read:profile": "Read the token owner's profile",
  "read:data": "Read resources",
  "write:data": "Create and delete resources",
};
