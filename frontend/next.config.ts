import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

// Proxy "/api/*" (and the API's docs/spec/health) to the backend so the whole
// product lives behind a single URL. Override the target for local dev with
// API_PROXY_TARGET (e.g. http://localhost:4000).
const API = process.env.API_PROXY_TARGET || "http://localhost:4000";

const nextConfig: NextConfig = {
  async rewrites() {
    return [
      { source: "/api/:path*", destination: `${API}/api/:path*` },
      { source: "/health", destination: `${API}/health` },
      { source: "/docs", destination: `${API}/docs` },
      { source: "/openapi.json", destination: `${API}/openapi.json` },
    ];
  },
};

export default withNextIntl(nextConfig);
