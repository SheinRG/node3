import type { z } from "zod";
import { providerError, type HttpError } from "../lib/http-error.js";

/**
 * Shared helpers for calling AI provider HTTP APIs. Provider details are
 * logged on the server; the browser only gets a friendly message.
 */

function friendlyMessage(provider: string, status: number): string {
  if (status === 401 || status === 403) {
    return `The server's ${provider} API key was rejected. Ask the site owner to check it.`;
  }
  if (status === 402) return `The ${provider} account is out of credit. Ask the site owner to top it up.`;
  if (status === 404) {
    return `The configured ${provider} model was not found. Ask the site owner to check the model name.`;
  }
  if (status === 429) return `The ${provider} AI service is busy or out of quota. Please try again later.`;
  if (status >= 500) return `The ${provider} AI service is having trouble right now. Please try again.`;
  return `The ${provider} AI service could not process this photo. Please try again.`;
}

/** Builds a 502 error for a non-2xx provider response. */
export async function failedResponseError(provider: string, response: Response): Promise<HttpError> {
  const detail = await response.text().catch(() => "");
  console.error(`[${provider}] HTTP ${response.status}: ${detail.slice(0, 500)}`);
  return providerError(friendlyMessage(provider, response.status));
}

/** Reads a JSON response and validates it, or throws a 502. */
export async function readJson<T extends z.ZodType>(
  provider: string,
  response: Response,
  schema: T,
): Promise<z.infer<T>> {
  let json: unknown;
  try {
    json = await response.json();
  } catch {
    throw providerError(`The ${provider} AI service returned an unreadable response.`);
  }
  const parsed = schema.safeParse(json);
  if (!parsed.success) {
    console.error(`[${provider}] Unexpected response shape:`, parsed.error.issues.slice(0, 3));
    throw providerError(`The ${provider} AI service returned an unexpected response.`);
  }
  return parsed.data;
}
