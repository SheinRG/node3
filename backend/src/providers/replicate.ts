import { setTimeout as sleep } from "node:timers/promises";
import { z } from "zod";
import { badRequest, providerError } from "../lib/http-error.js";
import { sniffImageType, toDataUrl } from "../lib/image-data.js";
import { failedResponseError, readJson } from "./provider-http.js";
import type { RenderProvider } from "./render-provider.js";

/**
 * AI render with a Replicate inpainting model (default: FLUX Fill Pro,
 * https://replicate.com/black-forest-labs/flux-fill-pro). Only the white
 * area of the mask is repainted, so the rest of the photo stays untouched.
 *
 * Flow (https://replicate.com/docs/topics/predictions/create-a-prediction):
 * create a prediction with "Prefer: wait" (the API holds the request up to
 * 60s), poll GET /predictions/{id} if it is still running, then download the
 * output file (served from replicate.delivery, expires after 1 hour).
 */

const API_BASE = "https://api.replicate.com/v1";
const REPLICATE = "Replicate";
const POLL_INTERVAL_MS = 1500;
const MODEL_REF = /^([\w.-]+)\/([\w.-]+)(?::([a-f0-9]{16,}))?$/;

const predictionSchema = z.object({
  id: z.string().regex(/^[\w-]+$/),
  status: z.string(),
  output: z.unknown().optional(),
  error: z.unknown().optional(),
});
type Prediction = z.infer<typeof predictionSchema>;

const httpsUrl = z.url({ protocol: /^https$/ });
const outputSchema = z.union([httpsUrl, z.array(httpsUrl).min(1)]);

/** "owner/name" uses the official-model endpoint; "owner/name:version" pins a version. */
export function predictionRequest(model: string, input: Record<string, unknown>) {
  const match = MODEL_REF.exec(model);
  if (!match) throw providerError("The Replicate model name on the server is invalid.");
  const [, owner, name, version] = match;
  return version
    ? { url: `${API_BASE}/predictions`, body: { version, input } }
    : { url: `${API_BASE}/models/${owner}/${name}/predictions`, body: { input } };
}

/** Accepts both a single URL and a list of URLs (some models return arrays). */
export function outputUrl(output: unknown): string {
  const parsed = outputSchema.safeParse(output);
  if (!parsed.success) throw providerError("The Replicate model did not return an image.");
  return Array.isArray(parsed.data) ? (parsed.data[0] ?? "") : parsed.data;
}

const isFinished = (status: string) => ["succeeded", "failed", "canceled", "aborted"].includes(status);

export function createReplicateRenderProvider(options: {
  apiToken: string;
  model: string;
  timeoutMs: number;
  /** Only tests change this. */
  pollIntervalMs?: number;
}): RenderProvider {
  const { apiToken, model, timeoutMs, pollIntervalMs = POLL_INTERVAL_MS } = options;
  const headers = { authorization: `Bearer ${apiToken}`, "content-type": "application/json" };

  async function getPrediction(id: string, signal: AbortSignal): Promise<Prediction> {
    const response = await fetch(`${API_BASE}/predictions/${id}`, { headers, signal });
    if (!response.ok) throw await failedResponseError(REPLICATE, response);
    return readJson(REPLICATE, response, predictionSchema);
  }

  async function downloadImage(url: string, signal: AbortSignal) {
    const response = await fetch(url, { signal });
    if (!response.ok) throw await failedResponseError(REPLICATE, response);
    const bytes = Buffer.from(await response.arrayBuffer());
    const mimeType = sniffImageType(bytes);
    if (!mimeType) throw providerError("The Replicate model returned a file that is not an image.");
    return { image: bytes.toString("base64"), mimeType };
  }

  return {
    name: "replicate",
    model,
    usesMask: true,
    async render(input, signal) {
      if (!input.mask) throw badRequest("A mask of the areas to change is required for this render provider.");
      const request = predictionRequest(model, {
        prompt: input.prompt,
        image: toDataUrl(input.image),
        mask: toDataUrl(input.mask),
        output_format: "jpg",
      });

      const response = await fetch(request.url, {
        method: "POST",
        headers: {
          ...headers,
          prefer: "wait",
          // Let Replicate cancel the job itself if we have given up on it.
          "cancel-after": `${Math.max(5, Math.ceil(timeoutMs / 1000))}s`,
        },
        body: JSON.stringify(request.body),
        signal,
      });
      if (!response.ok) throw await failedResponseError(REPLICATE, response);
      let prediction = await readJson(REPLICATE, response, predictionSchema);

      while (!isFinished(prediction.status)) {
        await sleep(pollIntervalMs, undefined, { signal });
        prediction = await getPrediction(prediction.id, signal);
      }
      if (prediction.status !== "succeeded") {
        console.error(`[Replicate] Prediction ${prediction.id} ${prediction.status}:`, prediction.error);
        throw providerError("The AI render failed on Replicate. Please try again.");
      }

      const image = await downloadImage(outputUrl(prediction.output), signal);
      return { ...image, provider: "replicate", model };
    },
  };
}
