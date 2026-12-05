import { z } from "zod";
import { isRegionType, type RegionType } from "./domain.js";

/**
 * Turns the vision model's JSON answer into safe pixel-space detections.
 *
 * We ask the model for Gemini's native format (see providers/detect.ts):
 *   box_2d:   [ymin, xmin, ymax, xmax] normalized to 0-1000
 *   point_2d: [y, x]                   normalized to 0-1000 (optional)
 * Every item is validated on its own: broken items are dropped, not fatal.
 */

export interface Detection {
  type: RegionType;
  /** [x1, y1, x2, y2] in image pixels, x1 < x2 and y1 < y2 */
  box: [number, number, number, number];
  /** [x, y] in image pixels, inside the box */
  point: [number, number];
}

export const NORMALIZED_SCALE = 1000;
export const MAX_DETECTIONS = 60;
/** Boxes thinner than this (in px) are treated as noise. */
const MIN_BOX_SIZE_PX = 2;

const rawItemSchema = z.object({
  type: z.string(),
  box_2d: z.array(z.number()).length(4),
  point_2d: z.array(z.number()).length(2).nullish(),
});

const rootSchema = z.union([
  z.object({ detections: z.array(z.unknown()) }),
  z.array(z.unknown()),
]);

export class DetectionParseError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "DetectionParseError";
  }
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function normalizeType(raw: string): RegionType | null {
  const type = raw.trim().toLowerCase().replace(/[\s-]+/g, "_");
  return isRegionType(type) ? type : null;
}

/** Removes a ```json ... ``` fence in case the model added one anyway. */
function stripCodeFence(text: string): string {
  const fenced = /^```(?:json)?\s*([\s\S]*?)\s*```$/i.exec(text.trim());
  return fenced?.[1] ?? text.trim();
}

/** Converts one validated model item to pixels, or returns null if unusable. */
export function toPixelDetection(
  item: z.infer<typeof rawItemSchema>,
  width: number,
  height: number,
): Detection | null {
  const type = normalizeType(item.type);
  const [ymin = 0, xmin = 0, ymax = 0, xmax = 0] = item.box_2d;
  if (!type) return null;

  const toX = (value: number) => Math.round(clamp((value / NORMALIZED_SCALE) * width, 0, width));
  const toY = (value: number) => Math.round(clamp((value / NORMALIZED_SCALE) * height, 0, height));
  // Models occasionally swap min/max, so sort each axis.
  const x1 = toX(Math.min(xmin, xmax));
  const x2 = toX(Math.max(xmin, xmax));
  const y1 = toY(Math.min(ymin, ymax));
  const y2 = toY(Math.max(ymin, ymax));
  if (x2 - x1 < MIN_BOX_SIZE_PX || y2 - y1 < MIN_BOX_SIZE_PX) return null;

  const center: [number, number] = [Math.round((x1 + x2) / 2), Math.round((y1 + y2) / 2)];
  let point = center;
  if (item.point_2d) {
    const [py = 0, px = 0] = item.point_2d;
    const x = toX(px);
    const y = toY(py);
    // A point outside its own box is almost certainly wrong: fall back to the center.
    if (x >= x1 && x <= x2 && y >= y1 && y <= y2) point = [x, y];
  }

  return { type, box: [x1, y1, x2, y2], point };
}

/** Parses the model's raw text answer. Throws DetectionParseError if it is not usable JSON. */
export function parseDetections(text: string, width: number, height: number): Detection[] {
  let json: unknown;
  try {
    json = JSON.parse(stripCodeFence(text));
  } catch {
    throw new DetectionParseError("Vision model did not return valid JSON");
  }
  const root = rootSchema.safeParse(json);
  if (!root.success) throw new DetectionParseError("Vision model JSON has an unexpected shape");
  const items = Array.isArray(root.data) ? root.data : root.data.detections;

  const detections: Detection[] = [];
  for (const raw of items) {
    const item = rawItemSchema.safeParse(raw);
    if (!item.success) continue;
    const detection = toPixelDetection(item.data, width, height);
    if (detection) detections.push(detection);
    if (detections.length >= MAX_DETECTIONS) break;
  }
  return detections;
}
