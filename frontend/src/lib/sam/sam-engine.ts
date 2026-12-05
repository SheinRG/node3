import { cleanMask, traceContours } from "@/lib/imaging/mask-ops";
import type { PixelBuffer } from "@/types/geometry";
import { BOX_CLIP_MARGIN } from "./config";
import { boxToGrid, chooseMask, upscaleMask, validGridSize } from "./mask-logits";
import { clipMaskToBox, normalizeBox, toModelPrompt, type Size } from "./prompts";
import { SamError, type SamBackend, type SamMaskResult, type SamPrompt } from "./protocol";
import { loadSam, Tensor, type LoadedSam, type SamEmbeddings } from "./transformers-adapter";

/**
 * Worker-side SAM state: one loaded model and the embeddings of one image
 * (computed once per image key, reused for every click).
 */

interface Prepared {
  key: string;
  embeddings: SamEmbeddings;
  original: Size;
  reshaped: Size;
}

const CONTOUR_TOLERANCE = 1.5;

export function createSamEngine() {
  let loading: Promise<LoadedSam> | null = null;
  let loaded: LoadedSam | null = null;
  let prepared: Prepared | null = null;

  function requireModel(): LoadedSam {
    if (!loaded) throw new SamError("not_loaded", "The segmentation model isn't loaded yet.");
    return loaded;
  }

  async function load(modelId: string, onProgress: (fraction: number) => void): Promise<SamBackend> {
    loading ??= loadSam(modelId, onProgress).catch((error: unknown) => {
      loading = null;
      throw error;
    });
    loaded = await loading;
    return loaded.backend;
  }

  async function prepare(key: string, pixels: PixelBuffer): Promise<void> {
    const model = requireModel();
    if (prepared?.key === key) return;
    let result: Awaited<ReturnType<LoadedSam["encode"]>>;
    try {
      result = await model.encode(pixels);
    } catch (error) {
      if (error instanceof SamError) throw error;
      throw new SamError("encode_failed", "We couldn't analyze this photo.");
    }
    if (prepared) {
      prepared.embeddings.image_embeddings.dispose();
      prepared.embeddings.image_positional_embeddings.dispose();
    }
    prepared = { key, ...result };
  }

  async function segment(key: string, prompt: SamPrompt, withContours: boolean): Promise<SamMaskResult> {
    const model = requireModel();
    const image = prepared;
    if (!image || image.key !== key) throw new SamError("image_not_ready", "The photo is still being analyzed.");

    const input = toModelPrompt(prompt, image.original, image.reshaped);
    const feeds: Record<string, Tensor> = {
      ...image.embeddings,
      input_points: new Tensor("float32", input.coords, [1, 1, input.count, 2]),
      input_labels: new Tensor("int64", input.labels, [1, 1, input.count]),
    };
    if (input.box && model.acceptsBoxes) feeds.input_boxes = new Tensor("float32", input.box, [1, 1, 4]);

    let output: Awaited<ReturnType<LoadedSam["decode"]>>;
    try {
      output = await model.decode(feeds);
    } catch (error) {
      if (error instanceof SamError) throw error;
      throw new SamError("decode_failed", "Segmentation failed for this point.");
    }

    const grid = output.dims[output.dims.length - 1];
    const masks = { data: output.masks, count: output.dims[output.dims.length - 3], grid };
    const box = prompt.box ? normalizeBox(prompt.box, image.original) : null;
    const emulateBox = box !== null && !model.acceptsBoxes;
    const gridBox = emulateBox ? boxToGrid(box, image.original, image.reshaped, grid) : null;
    const index = chooseMask(output.scores, masks, validGridSize(image.reshaped, grid), gridBox);

    let mask = upscaleMask(masks, index, image.original, image.reshaped);
    if (emulateBox) mask = clipMaskToBox(mask, box, BOX_CLIP_MARGIN);
    mask = cleanMask(mask);
    return {
      mask,
      score: output.scores[index],
      contours: withContours ? traceContours(mask, CONTOUR_TOLERANCE) : [],
    };
  }

  return { load, prepare, segment };
}
