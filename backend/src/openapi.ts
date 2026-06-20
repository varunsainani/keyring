import { RATE_LIMIT_PER_MIN } from "./lib/env";
import { SCOPES, SCOPE_DESCRIPTIONS } from "./lib/scopes";

// Hand-maintained OpenAPI 3 document for the public, token-authenticated API.
// Kept in sync with the /api/v1 routes; the audit phase verifies the match.
export function buildOpenApiSpec() {
  const scopeList = SCOPES.map((s) => `\`${s}\` (${SCOPE_DESCRIPTIONS[s]})`).join(", ");
  const errorSchema = {
    type: "object",
    properties: { error: { type: "string" } },
  };
  return {
    openapi: "3.0.3",
    info: {
      title: "Keyring API",
      version: "1.0.0",
      description:
        "Personal Access Token authentication demo.\n\n" +
        "Create a scoped token in the dashboard, then call this API with " +
        "`Authorization: Bearer kr_live_...`.\n\n" +
        `Available scopes: ${scopeList}.\n\n` +
        `Rate limit: ${RATE_LIMIT_PER_MIN} requests per minute per token ` +
        "(see the `X-RateLimit-*` response headers).\n\n" +
        "Localize error messages by sending an `X-Locale: en | es | pt` header.",
    },
    servers: [{ url: "/api" }],
    components: {
      securitySchemes: {
        PersonalAccessToken: {
          type: "http",
          scheme: "bearer",
          bearerFormat: "kr_live_...",
          description: "A Personal Access Token created in the Keyring dashboard.",
        },
      },
      schemas: {
        Error: errorSchema,
        Profile: {
          type: "object",
          properties: {
            id: { type: "string" },
            email: { type: "string" },
            name: { type: "string" },
            createdAt: { type: "string", format: "date-time" },
          },
        },
        Resource: {
          type: "object",
          properties: {
            id: { type: "string" },
            name: { type: "string" },
            value: { type: "string" },
            createdAt: { type: "string", format: "date-time" },
          },
        },
      },
    },
    security: [{ PersonalAccessToken: [] }],
    paths: {
      "/v1/me": {
        get: {
          summary: "Get the token owner's profile",
          description: "Requires the `read:profile` scope.",
          security: [{ PersonalAccessToken: ["read:profile"] }],
          responses: {
            "200": {
              description: "The profile",
              content: {
                "application/json": {
                  schema: {
                    type: "object",
                    properties: { data: { $ref: "#/components/schemas/Profile" } },
                  },
                },
              },
            },
            "401": { description: "Missing, invalid, expired, or revoked token", content: { "application/json": { schema: { $ref: "#/components/schemas/Error" } } } },
            "403": { description: "Token lacks the read:profile scope", content: { "application/json": { schema: { $ref: "#/components/schemas/Error" } } } },
            "429": { description: "Rate limit exceeded", content: { "application/json": { schema: { $ref: "#/components/schemas/Error" } } } },
          },
        },
      },
      "/v1/data": {
        get: {
          summary: "List resources",
          description: "Requires the `read:data` scope.",
          security: [{ PersonalAccessToken: ["read:data"] }],
          responses: {
            "200": {
              description: "Resources",
              content: {
                "application/json": {
                  schema: {
                    type: "object",
                    properties: { data: { type: "array", items: { $ref: "#/components/schemas/Resource" } } },
                  },
                },
              },
            },
            "401": { description: "Invalid token", content: { "application/json": { schema: { $ref: "#/components/schemas/Error" } } } },
            "403": { description: "Missing read:data scope", content: { "application/json": { schema: { $ref: "#/components/schemas/Error" } } } },
            "429": { description: "Rate limit exceeded", content: { "application/json": { schema: { $ref: "#/components/schemas/Error" } } } },
          },
        },
        post: {
          summary: "Create a resource",
          description: "Requires the `write:data` scope.",
          security: [{ PersonalAccessToken: ["write:data"] }],
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  required: ["name", "value"],
                  properties: { name: { type: "string" }, value: { type: "string" } },
                },
              },
            },
          },
          responses: {
            "201": {
              description: "Created",
              content: {
                "application/json": {
                  schema: { type: "object", properties: { data: { $ref: "#/components/schemas/Resource" } } },
                },
              },
            },
            "400": { description: "Validation error", content: { "application/json": { schema: { $ref: "#/components/schemas/Error" } } } },
            "401": { description: "Invalid token", content: { "application/json": { schema: { $ref: "#/components/schemas/Error" } } } },
            "403": { description: "Missing write:data scope", content: { "application/json": { schema: { $ref: "#/components/schemas/Error" } } } },
            "429": { description: "Rate limit exceeded", content: { "application/json": { schema: { $ref: "#/components/schemas/Error" } } } },
          },
        },
      },
      "/v1/data/{id}": {
        delete: {
          summary: "Delete a resource",
          description: "Requires the `write:data` scope.",
          security: [{ PersonalAccessToken: ["write:data"] }],
          parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }],
          responses: {
            "200": { description: "Deleted", content: { "application/json": { schema: { type: "object", properties: { ok: { type: "boolean" } } } } } },
            "401": { description: "Invalid token", content: { "application/json": { schema: { $ref: "#/components/schemas/Error" } } } },
            "403": { description: "Missing write:data scope", content: { "application/json": { schema: { $ref: "#/components/schemas/Error" } } } },
            "404": { description: "Resource not found", content: { "application/json": { schema: { $ref: "#/components/schemas/Error" } } } },
            "429": { description: "Rate limit exceeded", content: { "application/json": { schema: { $ref: "#/components/schemas/Error" } } } },
          },
        },
      },
    },
  };
}

// Self-contained Swagger UI page (loads assets from a CDN) — reliable on
// serverless, no bundled static files.
export function swaggerHtml(specUrl: string) {
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Keyring API Docs</title>
    <link rel="stylesheet" href="https://unpkg.com/swagger-ui-dist@5/swagger-ui.css" />
    <style>body{margin:0}</style>
  </head>
  <body>
    <div id="swagger-ui"></div>
    <script src="https://unpkg.com/swagger-ui-dist@5/swagger-ui-bundle.js" crossorigin></script>
    <script>
      window.ui = SwaggerUIBundle({ url: ${JSON.stringify(specUrl)}, dom_id: "#swagger-ui" });
    </script>
  </body>
</html>`;
}
