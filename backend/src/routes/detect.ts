import { Router } from "express";
import { getUserId } from "../middleware/auth.js";
import { notConfigured } from "../lib/http-error.js";
import { detectRequestSchema, parseBody } from "../lib/schemas.js";
import { runWithTimeout, signalOnClientClose } from "../lib/timeout.js";
import type { Detector } from "../providers/detect.js";
import { consumeQuota, jsonBody, type AiRouteDeps } from "./shared.js";

/**
 * POST /api/detect
 * Body: { image, width, height }
 * 200:  { detections: [{ type, box: [x1, y1, x2, y2], point: [x, y] }] } in image pixels
 */
export function createDetectRouter(detector: Detector | null, deps: AiRouteDeps): Router {
  const router = Router();

  if (!detector) {
    router.post("/detect", () => {
      throw notConfigured("Auto-detect is not configured on this server. Add a Gemini API key to enable it.");
    });
    return router;
  }

  router.post("/detect", deps.auth, jsonBody, async (req, res) => {
    const body = parseBody(detectRequestSchema, req.body);
    consumeQuota(deps, getUserId(res), "auto-detect runs");

    const detections = await runWithTimeout(
      deps.timeoutMs,
      (signal) => detector.detect(body, signal),
      signalOnClientClose(res),
    );
    res.json({ detections });
  });

  return router;
}
