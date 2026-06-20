// The fixed scope identifiers, mirrored from the backend. The identifiers
// themselves are never translated; the UI looks up a translated label and
// helper text per scope (see the "tokens.scopes" message namespace).
export const SCOPES = ["read:profile", "read:data", "write:data"] as const;
export type Scope = (typeof SCOPES)[number];

// Map a scope identifier to the message key suffix used under tokens.scopes.*
export const SCOPE_KEY: Record<string, string> = {
  "read:profile": "readProfile",
  "read:data": "readData",
  "write:data": "writeData",
};
