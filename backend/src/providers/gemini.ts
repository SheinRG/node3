import { providerError } from "../lib/http-error.js";
import { answerParts, generateContent, wasBlocked, type GeminiResponse } from "./gemini-client.js";
import type { RenderProvider } from "./render-provider.js";

/**
 * AI render with a Gemini image model ("Nano Banana" family).
 *
 * Gemini edits images from a text instruction (it has no mask input), so the
 * prompt names every surface to change and everything to keep. The output
 * keeps the input photo's size/aspect ratio by default.
 * Docs: https://aistudio.google.com/docs/image-generation
 */

/** Picks the generated image out of a generateContent response. */
export function extractImage(response: GeminiResponse): { data: string; mimeType: string } {
  const images = answerParts(response).filter((part) =>
    part.inlineData?.mimeType.startsWith("image/"),
  );
  const last = images[images.length - 1]?.inlineData;
  if (last) return { data: last.data, mimeType: last.mimeType };

  if (wasBlocked(response)) {
    throw providerError(
      "The AI declined to edit this photo (blocked by its safety filter). Try a different photo.",
    );
  }
  throw providerError("The AI did not return an image this time. Please try again.");
}

export function createGeminiRenderProvider(options: { apiKey: string; model: string }): RenderProvider {
  const { apiKey, model } = options;
  return {
    name: "gemini",
    model,
    usesMask: false,
    async render(input, signal) {
      const response = await generateContent({
        apiKey,
        model,
        signal,
        body: {
          contents: [
            {
              role: "user",
              parts: [
                { text: input.prompt },
                { inlineData: { mimeType: input.image.mimeType, data: input.image.base64 } },
              ],
            },
          ],
          generationConfig: { responseModalities: ["TEXT", "IMAGE"] },
        },
      });
      const image = extractImage(response);
      return { image: image.data, mimeType: image.mimeType, provider: "gemini", model };
    },
  };
}
