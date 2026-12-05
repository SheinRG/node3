import { z } from "zod";
import { failedResponseError, readJson } from "./provider-http.js";

/**
 * Minimal client for the Gemini API `models/{model}:generateContent` REST
 * endpoint (https://aistudio.google.com/api-reference/generate-content). Shared by the
 * render provider (image editing) and the detector (vision + JSON output).
 */

const API_BASE = "https://generativelanguage.googleapis.com/v1beta";
export const GEMINI = "Gemini";

const partSchema = z.object({
  text: z.string().optional(),
  inlineData: z.object({ mimeType: z.string(), data: z.string() }).optional(),
  /** true for the model's internal "thinking" parts, which we skip */
  thought: z.boolean().optional(),
});

const responseSchema = z.object({
  candidates: z
    .array(
      z.object({
        content: z.object({ parts: z.array(partSchema).optional() }).optional(),
        finishReason: z.string().optional(),
      }),
    )
    .optional(),
  promptFeedback: z.object({ blockReason: z.string().optional() }).optional(),
});

export type GeminiResponse = z.infer<typeof responseSchema>;
export type GeminiPart = z.infer<typeof partSchema>;

export interface GenerateContentRequest {
  apiKey: string;
  model: string;
  /** The JSON body: { contents, generationConfig, ... } */
  body: Record<string, unknown>;
  signal: AbortSignal;
}

export async function generateContent({
  apiKey,
  model,
  body,
  signal,
}: GenerateContentRequest): Promise<GeminiResponse> {
  const response = await fetch(`${API_BASE}/models/${encodeURIComponent(model)}:generateContent`, {
    method: "POST",
    headers: { "x-goog-api-key": apiKey, "content-type": "application/json" },
    body: JSON.stringify(body),
    signal,
  });
  if (!response.ok) throw await failedResponseError(GEMINI, response);
  return readJson(GEMINI, response, responseSchema);
}

/** The answer parts of the first candidate, without "thinking" parts. */
export function answerParts(response: GeminiResponse): GeminiPart[] {
  const parts = response.candidates?.[0]?.content?.parts ?? [];
  return parts.filter((part) => !part.thought);
}

/** true when Gemini refused to answer because of a safety or policy filter. */
export function wasBlocked(response: GeminiResponse): boolean {
  if (response.promptFeedback?.blockReason) return true;
  const reason = response.candidates?.[0]?.finishReason ?? "";
  return /SAFETY|PROHIBITED|BLOCKLIST|SPII|RECITATION/.test(reason);
}
