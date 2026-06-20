import express from "express";
import cors from "cors";
import helmet from "helmet";
import { CORS_ORIGIN } from "./lib/env";
import { locale } from "./middleware/locale";
import { errorHandler } from "./middleware/error";
import routes from "./routes";
import { buildOpenApiSpec, swaggerHtml } from "./openapi";

export function createApp() {
  const app = express();
  app.set("trust proxy", true);

  // CSP disabled so the CDN-hosted Swagger UI page can load.
  app.use(helmet({ contentSecurityPolicy: false }));
  app.use(
    cors({
      origin: CORS_ORIGIN,
      // Expose rate-limit headers so cross-origin API consumers can read them.
      exposedHeaders: [
        "X-RateLimit-Limit",
        "X-RateLimit-Remaining",
        "X-RateLimit-Reset",
        "Retry-After",
      ],
    }),
  );
  app.use(express.json());
  app.use(locale);

  app.get("/health", (_req, res) => res.json({ status: "ok" }));

  const spec = buildOpenApiSpec();
  app.get("/openapi.json", (_req, res) => res.json(spec));
  app.get("/docs", (_req, res) => res.type("html").send(swaggerHtml("/openapi.json")));

  app.use("/api", routes);

  app.use(errorHandler);
  return app;
}

export default createApp;
