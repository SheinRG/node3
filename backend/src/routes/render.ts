import { Router } from "express";
import { getUserId } from "../middleware/auth.js";
import { badRequest, notConfigured } from "../lib/http-error.js";
import { buildRenderPrompt } from "../lib/render-prompt.js";
import { parseBody, renderRequestSchema } from "../lib/schemas.js";
import { runWithTimeout, signalOnClientClose } from "../lib/timeout.js";
import type { RenderProvider } from "../providers/render-provider.js";
import { consumeQuota, jsonBody, type AiRouteDeps } from "./shared.js";

/**
 * POST /api/render
 * Body: { image, mask?, width, height, assignments: [...] }
 * 200:  { image, mimeType, provider, model }
 */
export function createRenderRouter(provider: RenderProvider | null, deps: AiRouteDeps): Router {
  const router = Router();

  if (!provider) {
    router.post("/render", () => {
      throw notConfigured(
        "AI render is not configured on this server. Add an AI key to enable photorealistic renders.",
      );
    });
    return router;
  }

  router.post("/render", deps.auth, jsonBody, async (req, res) => {
    const body = parseBody(renderRequestSchema, req.body);
    if (provider.usesMask && !body.mask) {
      throw badRequest("Invalid request. mask: this render provider needs a mask of the areas to change");
    }
    consumeQuota(deps, getUserId(res), "AI renders");

    const output = await runWithTimeout(
      deps.timeoutMs,
      (signal) =>
        provider.render(
          {
            image: body.image,
            mask: body.mask,
            width: body.width,
            height: body.height,
            prompt: buildRenderPrompt(body.assignments),
          },
          signal,
        ),
      signalOnClientClose(res),
    );
    res.json(output);
  });

  return router;
}
