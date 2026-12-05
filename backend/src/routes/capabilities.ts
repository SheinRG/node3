import { Router } from "express";
import type { RenderProviderName } from "../config.js";

/**
 * GET /api/capabilities (public)
 * Tells the frontend which optional AI features are switched on, so it can
 * show an explanation dialog instead of a button that would only fail.
 */
export interface Capabilities {
  render: {
    enabled: boolean;
    provider: RenderProviderName | "none";
    /** true when the provider repaints only the masked area (send `mask`). */
    usesMask: boolean;
    limitPerHour: number;
  };
  detect: { enabled: boolean; limitPerHour: number };
}

export function createCapabilitiesRouter(capabilities: Capabilities): Router {
  const router = Router();
  router.get("/capabilities", (_req, res) => {
    res.json(capabilities);
  });
  return router;
}
