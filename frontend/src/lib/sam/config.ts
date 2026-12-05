/**
 * SAM settings. The model id comes from env (no key needed); it is read on
 * the main thread and sent to the worker, so worker bundling never depends
 * on env inlining.
 */

export const DEFAULT_SAM_MODEL_ID = "Xenova/slimsam-77-uniform";

export function samModelId(): string {
  const value = process.env.NEXT_PUBLIC_SAM_MODEL_ID?.trim();
  return value ? value : DEFAULT_SAM_MODEL_ID;
}

/** delay before decoding after a click, coalesces quick double clicks */
export const SAM_DECODE_DEBOUNCE_MS = 60;

/** A detection box is grown by this fraction before clipping the SAM mask to it. */
export const BOX_CLIP_MARGIN = 0.04;

/** SAM's low-res mask grid (pred_masks is 256x256 for a 1024px padded input). */
export const SAM_MASK_GRID = 256;
export const SAM_INPUT_SIZE = 1024;
