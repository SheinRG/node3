import type { RegionType } from "@/data/region-types";
import type { RegionMeasurement } from "@/lib/estimation/area";
import type { BinaryMask, Mat3, PixelBuffer } from "@/types/geometry";
import type { TextureId } from "@/types/material";
import type { ProjectSettings, RLEMask } from "@/types/project";
import type { PixelRect } from "./mask-core";
import type { QualityReport } from "./quality";

/**
 * Typed messages between the app and workers/imaging.worker.ts.
 *
 * To add a message type (e.g. "area"):
 *   1. add `area: { request: AreaPayload; result: AreaResult }` to ImagingMessages;
 *   2. add an `area` handler in worker-handlers.ts (the compiler insists);
 *   3. add a small wrapper in worker-client.ts around sendImagingRequest.
 */

export interface QualityPayload {
  /** processed (downscaled) photo; copied, the caller keeps its buffer */
  pixels: PixelBuffer;
  /** dimensions before downscaling */
  original: { width: number; height: number };
}

export interface RenderLayerPayload {
  base: PixelBuffer;
  mask: BinaryMask;
  /** union of openings, never painted by wall materials */
  exclude: BinaryMask | null;
  /** the texture is generated (and cached) inside the worker */
  textureId: TextureId;
  colorHex: string;
  /** defaults to isOverlayTexture(textureId) (glass / railings) */
  isOverlayMaterial?: boolean;
  /** 0..1 */
  strength: number;
  /** image px -> rectified px; null = identity */
  H: Mat3 | null;
  /** rectified px per ft; null = fallback guess */
  rectPxPerFt: number | null;
  softEdges?: boolean;
}

export interface RenderLayerResult {
  /** full-size RGBA layer, alpha 0 outside the region */
  layer: PixelBuffer;
  /** bounding box of the region (null if empty): only this part needs drawing */
  bounds: PixelRect | null;
}

export interface MeasureRegionInput {
  id: string;
  type: RegionType;
  /** image-space RLE, decoded inside the worker */
  mask: RLEMask;
  pillarSides?: number;
  railingHeightFt?: number;
  suggested?: boolean;
}

export interface MeasurePayload {
  /** processed photo size; masks of another size (or undecodable) are skipped */
  imageSize: { width: number; height: number };
  /** image px -> rectified px */
  H: Mat3;
  ftPerPx: number;
  accuracyPct: number;
  perspectiveApplied: boolean;
  settings: Pick<ProjectSettings, "defaultPillarSides" | "defaultRailingHeightFt">;
  regions: MeasureRegionInput[];
}

export interface ImagingMessages {
  quality: { request: QualityPayload; result: QualityReport };
  renderLayer: { request: RenderLayerPayload; result: RenderLayerResult };
  measure: { request: MeasurePayload; result: RegionMeasurement[] };
}

export type ImagingMessageType = keyof ImagingMessages;
export type ImagingPayload<K extends ImagingMessageType> = ImagingMessages[K]["request"];
export type ImagingResult<K extends ImagingMessageType = ImagingMessageType> = ImagingMessages[K]["result"];

/** Discriminated union of every request: `{ id, type, ...payload }`. */
export type ImagingRequest = {
  [K in ImagingMessageType]: { id: number; type: K } & ImagingPayload<K>;
}[ImagingMessageType];

export type ImagingResponse =
  | { id: number; ok: true; type: ImagingMessageType; result: ImagingResult }
  | { id: number; ok: false; error: string };
