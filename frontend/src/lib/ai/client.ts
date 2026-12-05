import { z } from "zod";
import { REGION_TYPES } from "@/data/region-types";
import { isSupabaseConfigured, publicEnv } from "@/lib/env";
import { createClient } from "@/lib/supabase/client";

/**
 * Client for the optional Facade backend (AI render + auto-detect).
 * Everything degrades to "disabled" when the backend isn't reachable.
 */

const capabilitiesSchema = z.object({
  render: z.object({ enabled: z.boolean(), provider: z.string(), usesMask: z.boolean().optional() }),
  detect: z.object({ enabled: z.boolean() }),
});
export type Capabilities = z.infer<typeof capabilitiesSchema>;

const DISABLED: Capabilities = { render: { enabled: false, provider: "none" }, detect: { enabled: false } };

let capabilitiesPromise: Promise<Capabilities> | null = null;

export function getCapabilities(): Promise<Capabilities> {
  if (capabilitiesPromise) return capabilitiesPromise;
  const base = publicEnv.apiUrl;
  // AI routes need a signed-in user, so local demo mode never has them.
  if (!base || !isSupabaseConfigured()) return (capabilitiesPromise = Promise.resolve(DISABLED));
  capabilitiesPromise = fetch(`${base}/api/capabilities`, { signal: AbortSignal.timeout(5000) })
    .then(async (res) => (res.ok ? capabilitiesSchema.parse(await res.json()) : DISABLED))
    .catch(() => DISABLED);
  return capabilitiesPromise;
}

const errorSchema = z.object({ error: z.object({ code: z.string(), message: z.string() }) });

export class AiError extends Error {}

/** POSTs JSON to the backend with the Supabase access token. */
export async function postAi<T>(path: string, body: unknown, schema: z.ZodType<T>, timeoutMs = 70_000): Promise<T> {
  const base = publicEnv.apiUrl;
  if (!base) throw new AiError("The AI service isn't configured.");
  const { data } = await createClient().auth.getSession();
  const token = data.session?.access_token;
  if (!token) throw new AiError("Sign in again to use AI features.");
  let res: Response;
  try {
    res = await fetch(`${base}${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch {
    throw new AiError("Couldn't reach the AI service. Check your connection and try again.");
  }
  const json: unknown = await res.json().catch(() => null);
  if (!res.ok) {
    const parsed = errorSchema.safeParse(json);
    throw new AiError(parsed.success ? parsed.data.error.message : `The AI service failed (${res.status}).`);
  }
  return schema.parse(json);
}

export const detectionSchema = z.object({
  type: z.enum(REGION_TYPES),
  box: z.tuple([z.number(), z.number(), z.number(), z.number()]),
  point: z.tuple([z.number(), z.number()]),
});
export type Detection = z.infer<typeof detectionSchema>;

export function detectRegions(image: string, width: number, height: number): Promise<Detection[]> {
  return postAi("/api/detect", { image, width, height }, z.object({ detections: z.array(detectionSchema) })).then(
    (r) => r.detections,
  );
}

/** Reads an image URL (blob: or signed) as a JPEG/PNG data URL for the backend. */
export async function urlToDataUrl(url: string): Promise<string> {
  const blob = await (await fetch(url)).blob();
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new AiError("Couldn't read the photo."));
    reader.readAsDataURL(blob);
  });
}
