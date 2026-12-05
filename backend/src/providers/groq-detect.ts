import { z } from "zod";
import { DetectionParseError, parseDetections } from "../lib/detections.js";
import { providerError } from "../lib/http-error.js";
import { toDataUrl } from "../lib/image-data.js";
import { DETECTION_PROMPT, type Detector } from "./detect.js";

/**
 * Auto-detect with a Groq vision model through Groq's OpenAI-compatible
 * chat completions API. Uses the same prompt and answer format as Gemini
 * (boxes normalized to 0-1000), so lib/detections.ts parses both.
 */

const GROQ_URL = "https://api.groq.com/openai/v1/chat/completions";

const responseSchema = z.object({
  choices: z.array(z.object({ message: z.object({ content: z.string().nullable() }) })).min(1),
});

const JSON_INSTRUCTIONS =
  'Answer with JSON only, exactly in this shape: {"detections":[{"type":"window","box_2d":[ymin,xmin,ymax,xmax],"point_2d":[y,x]}]}';

export function createGroqDetector(options: { apiKey: string; model: string }): Detector {
  const { apiKey, model } = options;
  return {
    model,
    async detect({ image, width, height }, signal) {
      const res = await fetch(GROQ_URL, {
        method: "POST",
        signal,
        headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          model,
          temperature: 0.1,
          max_tokens: 4096,
          response_format: { type: "json_object" },
          messages: [
            {
              role: "user",
              content: [
                { type: "text", text: `${DETECTION_PROMPT} ${JSON_INSTRUCTIONS}` },
                { type: "image_url", image_url: { url: toDataUrl(image) } },
              ],
            },
          ],
        }),
      });
      if (!res.ok) {
        const detail = await res.text().catch(() => "");
        console.error(`[Groq] ${res.status}: ${detail.slice(0, 300)}`);
        throw providerError("The AI service could not analyse this photo. Please try again.");
      }
      const parsed = responseSchema.safeParse(await res.json());
      const text = parsed.success ? (parsed.data.choices[0]?.message.content ?? "") : "";
      if (!text) throw providerError("The AI did not return any detections this time. Please try again.");
      try {
        return parseDetections(text, width, height);
      } catch (error) {
        if (error instanceof DetectionParseError) {
          console.error(`[Groq] ${error.message}: ${text.slice(0, 300)}`);
          throw providerError("The AI returned an unreadable answer. Please try again.");
        }
        throw error;
      }
    },
  };
}
