import cors from "cors";
import express, { type Express } from "express";
import type { AppConfig } from "./config.js";
import { createRateLimiter } from "./lib/rate-limiter.js";
import type { TokenVerifier } from "./lib/supabase-auth.js";
import { requireAuth } from "./middleware/auth.js";
import { errorHandler, notFound } from "./middleware/error-handler.js";
import type { Detector } from "./providers/detect.js";
import type { RenderProvider } from "./providers/render-provider.js";
import { createCapabilitiesRouter } from "./routes/capabilities.js";
import { createDetectRouter } from "./routes/detect.js";
import { createRenderRouter } from "./routes/render.js";

const HOUR_MS = 60 * 60 * 1000;

/** Everything the app needs. Tests pass fakes; index.ts passes the real ones. */
export interface AppDeps {
  config: AppConfig;
  /** null when Supabase is not configured */
  verifyToken: TokenVerifier | null;
  /** null when AI render is disabled */
  renderProvider: RenderProvider | null;
  /** null when auto-detect is disabled */
  detector: Detector | null;
  /** Clock for the rate limiters (tests move time forward). */
  now?: () => number;
}

export function createApp({ config, verifyToken, renderProvider, detector, now }: AppDeps): Express {
  const app = express();
  app.disable("x-powered-by");
  app.use(
    cors({
      origin: config.frontendOrigins,
      methods: ["GET", "POST"],
      allowedHeaders: ["Authorization", "Content-Type"],
      maxAge: 600,
    }),
  );

  app.get("/health", (_req, res) => {
    res.json({ ok: true });
  });

  const auth = requireAuth(verifyToken);
  const { renderPerHour, detectPerHour } = config.limits;

  app.use(
    "/api",
    createCapabilitiesRouter({
      render: {
        enabled: renderProvider !== null,
        provider: renderProvider?.name ?? "none",
        usesMask: renderProvider?.usesMask ?? false,
        limitPerHour: renderPerHour,
      },
      detect: { enabled: detector !== null, limitPerHour: detectPerHour },
    }),
    createRenderRouter(renderProvider, {
      auth,
      limiter: createRateLimiter({ limit: renderPerHour, windowMs: HOUR_MS, now }),
      limitPerHour: renderPerHour,
      timeoutMs: config.aiTimeoutMs,
    }),
    createDetectRouter(detector, {
      auth,
      limiter: createRateLimiter({ limit: detectPerHour, windowMs: HOUR_MS, now }),
      limitPerHour: detectPerHour,
      timeoutMs: config.aiTimeoutMs,
    }),
  );

  app.use(notFound);
  app.use(errorHandler);
  return app;
}
