import type { BinaryMask, PixelBuffer } from "@/types/geometry";
import type { Point } from "@/types/project";

/**
 * Typed messages between the app (lib/sam/sam-client.ts) and
 * workers/sam.worker.ts. All coordinates are processed-image pixels.
 */

export type SamBackend = "webgpu" | "wasm";

/** label 1 = include this spot, 0 = exclude it */
export interface SamPoint {
  x: number;
  y: number;
  label: 0 | 1;
}

/** [x1, y1, x2, y2] in image px */
export type SamBox = readonly [number, number, number, number];

export interface SamPrompt {
  points: readonly SamPoint[];
  box?: SamBox | null;
}

export interface SamMaskResult {
  /** cleaned (islands removed, holes filled), full image size */
  mask: BinaryMask;
  /** predicted IoU of the chosen mask, 0..1 */
  score: number;
  /** outline polygons for the preview, empty unless requested */
  contours: Point[][];
}

export interface SamMessages {
  load: { request: { modelId: string }; result: { backend: SamBackend } };
  /** the pixel buffer is transferred */
  prepare: { request: { key: string; pixels: PixelBuffer }; result: { key: string } };
  segment: {
    request: { key: string; prompt: SamPrompt; contours: boolean };
    result: SamMaskResult;
  };
}

export type SamMessageType = keyof SamMessages;
export type SamPayload<K extends SamMessageType> = SamMessages[K]["request"];
export type SamResult<K extends SamMessageType = SamMessageType> = SamMessages[K]["result"];

export type SamRequest = {
  [K in SamMessageType]: { id: number; type: K } & SamPayload<K>;
}[SamMessageType];

export type SamErrorCode =
  | "unsupported"
  | "load_failed"
  | "not_loaded"
  | "image_not_ready"
  | "encode_failed"
  | "decode_failed"
  | "cancelled"
  | "worker_crashed";

export type SamResponse =
  /** model download progress for a `load` request, 0..1 across all files */
  | { kind: "progress"; id: number; progress: number }
  | { kind: "result"; id: number; ok: true; result: SamResult }
  | { kind: "result"; id: number; ok: false; code: SamErrorCode; message: string };

export class SamError extends Error {
  constructor(
    readonly code: SamErrorCode,
    message: string,
  ) {
    super(message);
    this.name = "SamError";
  }
}

export function isSamCancelled(error: unknown): boolean {
  return error instanceof SamError && error.code === "cancelled";
}
