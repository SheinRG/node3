import { measureRegions, type MeasurableRegion, type RegionMeasurement } from "@/lib/estimation/area";
import type { PixelBuffer } from "@/types/geometry";
import type { TextureId } from "@/types/material";
import { renderRegionLayer, type LayerTexture } from "./compositor";
import { maskBoundingBox } from "./mask-core";
import { analyzeQuality } from "./quality";
import { decodeRLE } from "./rle";
import { buildMipChain } from "./texture-sampler";
import { generateTexture, isOverlayTexture } from "./textures";
import type {
  ImagingMessageType,
  ImagingPayload,
  ImagingRequest,
  ImagingResponse,
  ImagingResult,
  MeasurePayload,
} from "./worker-protocol";

/**
 * Message handlers run by workers/imaging.worker.ts. Kept free of worker
 * globals so they can be unit tested in Node.
 */

interface HandlerOutput<K extends ImagingMessageType> {
  result: ImagingResult<K>;
  /** buffers to transfer (zero-copy) back to the main thread */
  transfer: Transferable[];
}

type Handlers = {
  [K in ImagingMessageType]: (payload: ImagingPayload<K>) => HandlerOutput<K>;
};

const TEXTURE_CACHE_LIMIT = 24;
const textureCache = new Map<string, LayerTexture>();

/** Generated textures + mip chains, cached by texture id and color (LRU). */
export function getCachedTexture(textureId: TextureId, colorHex: string): LayerTexture {
  const key = `${textureId}|${colorHex.trim().toLowerCase()}`;
  const hit = textureCache.get(key);
  if (hit) {
    textureCache.delete(key);
    textureCache.set(key, hit);
    return hit;
  }
  const generated = generateTexture(textureId, colorHex);
  const texture: LayerTexture = { ...generated, mipLevels: buildMipChain(generated.pixels) };
  textureCache.set(key, texture);
  if (textureCache.size > TEXTURE_CACHE_LIMIT) {
    const oldest = textureCache.keys().next().value;
    if (oldest !== undefined) textureCache.delete(oldest);
  }
  return texture;
}

export function textureCacheSize(): number {
  return textureCache.size;
}

/**
 * Decodes each region's RLE mask and measures it in real units. Regions whose
 * mask does not match the image size or cannot be decoded are left out, so
 * the estimate lists them as "not measured" instead of failing as a whole.
 */
export function measureRleRegions(payload: MeasurePayload): RegionMeasurement[] {
  const { width, height } = payload.imageSize;
  const regions: MeasurableRegion[] = [];
  for (const region of payload.regions) {
    if (region.suggested || region.mask.width !== width || region.mask.height !== height) continue;
    try {
      const { id, type, pillarSides, railingHeightFt } = region;
      regions.push({ id, type, pillarSides, railingHeightFt, mask: decodeRLE(region.mask) });
    } catch {
      // invalid RLE: skip this region only
    }
  }
  return measureRegions({
    regions,
    H: payload.H,
    ftPerPx: payload.ftPerPx,
    accuracyPct: payload.accuracyPct,
    perspectiveApplied: payload.perspectiveApplied,
    settings: payload.settings,
  });
}

function transferList(buffer: PixelBuffer): Transferable[] {
  const backing = buffer.data.buffer;
  return backing instanceof ArrayBuffer ? [backing] : [];
}

const handlers: Handlers = {
  quality: ({ pixels, original }) => ({ result: analyzeQuality(pixels, original), transfer: [] }),

  renderLayer: (payload) => {
    const layer = renderRegionLayer({
      base: payload.base,
      mask: payload.mask,
      exclude: payload.exclude,
      texture: getCachedTexture(payload.textureId, payload.colorHex),
      isOverlayMaterial: payload.isOverlayMaterial ?? isOverlayTexture(payload.textureId),
      strength: payload.strength,
      H: payload.H,
      rectPxPerFt: payload.rectPxPerFt,
      softEdges: payload.softEdges,
    });
    return { result: { layer, bounds: maskBoundingBox(payload.mask) }, transfer: transferList(layer) };
  },

  measure: (payload) => ({ result: measureRleRegions(payload), transfer: [] }),
};

function runHandler<K extends ImagingMessageType>(type: K, payload: ImagingPayload<K>): HandlerOutput<K> {
  const handler: Handlers[K] = handlers[type];
  if (typeof handler !== "function") throw new Error(`Unknown imaging message type: ${String(type)}`);
  return handler(payload);
}

/** Runs one request; errors become `{ ok: false }` responses instead of throwing. */
export function handleImagingRequest(request: ImagingRequest): {
  response: ImagingResponse;
  transfer: Transferable[];
} {
  try {
    const { result, transfer } = runHandler(request.type, request);
    return { response: { id: request.id, ok: true, type: request.type, result }, transfer };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return { response: { id: request.id, ok: false, error: message }, transfer: [] };
  }
}
