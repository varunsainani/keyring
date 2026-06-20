import "express";

declare global {
  namespace Express {
    interface Request {
      // Set by the locale middleware.
      locale: string;
      t: (key: string, vars?: Record<string, string | number>) => string;
      // Set by the dashboard session middleware.
      userId?: string;
      // Set by the Personal Access Token middleware (public API).
      pat?: { id: string; userId: string; scopes: string[] };
    }
  }
}

export {};
