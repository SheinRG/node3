import { DetectionParseError, MAX_DETECTIONS, NORMALIZED_SCALE, parseDetections, type Detection } from "../lib/detections.js";
import { REGION_TYPES } from "../lib/domain.js";
import { providerError } from "../lib/http-error.js";
import type { Base64Image } from "../lib/image-data.js";
import { answerParts, generateContent, wasBlocked } from "./gemini-client.js";

/**
 * Auto-detect facade components with a Gemini vision model.
 *
 * We use Gemini's native box format ([ymin, xmin, ymax, xmax] normalized to
 * 0-1000, see https://aistudio.google.com/docs/image-understanding) and force
 * strict JSON with structured output (responseMimeType + responseJsonSchema).
 * lib/detections.ts converts the answer to pixels and drops bad items.
 */

export interface DetectInput {
  image: Base64Image;
  width: number;
  height: number;
}

export interface Detector {
  model: string;
  detect(input: DetectInput, signal: AbortSignal): Promise<Detection[]>;
}

const coordinate = { type: "integer", minimum: 0, maximum: NORMALIZED_SCALE };

export const DETECTION_JSON_SCHEMA = {
  type: "object",
  properties: {
    detections: {
      type: "array",
      maxItems: MAX_DETECTIONS,
      items: {
        type: "object",
        properties: {
          type: { type: "string", enum: [...REGION_TYPES] },
          box_2d: {
            type: "array",
            description: "[ymin, xmin, ymax, xmax] normalized to 0-1000",
            items: coordinate,
            minItems: 4,
            maxItems: 4,
          },
          point_2d: {
            type: "array",
            description: "[y, x] normalized to 0-1000, a point on the component itself",
            items: coordinate,
            minItems: 2,
            maxItems: 2,
          },
        },
        required: ["type", "box_2d", "point_2d"],
      },
    },
  },
  required: ["detections"],
} as const;

export const DETECTION_PROMPT = [
  "This is a photo of a house exterior. Detect its visible building components.",
  "Allowed types: wall (each distinct plastered, painted or clad wall surface), window, door,",
  "balcony (the visible front face), pillar, parapet, railing, gate, roof_edge (chajja, fascia or roof overhang edge).",
  "Return one item per individual component, for example each window separately.",
  "box_2d is [ymin, xmin, ymax, xmax] normalized to 0-1000.",
  "point_2d is [y, x] normalized to 0-1000 and must lie on the component itself,",
  "not on a hole, a reflection or an object in front of it (trees, cars, wires).",
  "Skip anything you are not confident about. Do not include people, vehicles or plants.",
].join(" ");

export function createGeminiDetector(options: { apiKey: string; model: string }): Detector {
  const { apiKey, model } = options;
  return {
    model,
    async detect({ image, width, height }, signal) {
      const response = await generateContent({
        apiKey,
        model,
        signal,
        body: {
          contents: [
            {
              role: "user",
              parts: [
                { inlineData: { mimeType: image.mimeType, data: image.base64 } },
                { text: DETECTION_PROMPT },
              ],
            },
          ],
          generationConfig: {
            responseMimeType: "application/json",
            responseJsonSchema: DETECTION_JSON_SCHEMA,
          },
        },
      });

      const text = answerParts(response)
        .map((part) => part.text ?? "")
        .join("");
      if (!text) {
        throw providerError(
          wasBlocked(response)
            ? "The AI declined to analyse this photo (blocked by its safety filter)."
            : "The AI did not return any detections this time. Please try again.",
        );
      }
      try {
        return parseDetections(text, width, height);
      } catch (error) {
        if (error instanceof DetectionParseError) {
          console.error(`[Gemini] ${error.message}: ${text.slice(0, 300)}`);
          throw providerError("The AI returned an unreadable answer. Please try again.");
        }
        throw error;
      }
    },
  };
}
