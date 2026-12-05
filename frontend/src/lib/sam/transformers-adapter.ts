import {
  AutoProcessor,
  env,
  LogLevel,
  RawImage,
  SamModel,
  Tensor,
  type DataType,
  type ProgressInfo,
} from "@huggingface/transformers";
import type { PixelBuffer } from "@/types/geometry";
import { SamError, type SamBackend } from "./protocol";
import type { Size } from "./prompts";

/**
 * The only file that touches Transformers.js (worker side). Its SAM typings
 * are loose (`any` call results, `from_pretrained` typed as the base class),
 * so results are narrowed here with runtime checks.
 *
 * Verified against @huggingface/transformers 4.3: `SamModel.from_pretrained`
 * accepts `device`, `dtype` and `progress_callback` (it emits aggregate
 * `progress_total` events), `get_image_embeddings` runs the vision encoder
 * once, and calling the model with cached embeddings runs only the
 * `prompt_encoder_mask_decoder` session. ONNX Runtime's WASM files load from
 * jsDelivr by default and models are cached with the Cache API.
 */

// Browser: models come from the Hub only (skips a /models/ probe that would 404).
env.allowLocalModels = false;
// ORT logs harmless warnings (e.g. CPU fallback for small ops on WebGPU).
env.logLevel = LogLevel.ERROR;

type Processor = Awaited<ReturnType<typeof AutoProcessor.from_pretrained>>;

export interface SamEmbeddings {
  image_embeddings: Tensor;
  image_positional_embeddings: Tensor;
}

export interface LoadedSam {
  backend: SamBackend;
  /** the SlimSAM ONNX export has no `input_boxes` input; boxes are emulated then */
  acceptsBoxes: boolean;
  encode(pixels: PixelBuffer): Promise<{ embeddings: SamEmbeddings; original: Size; reshaped: Size }>;
  decode(feeds: Record<string, Tensor>): Promise<{ scores: Float32Array; masks: Float32Array; dims: number[] }>;
}

interface GpuNavigator {
  gpu?: { requestAdapter(): Promise<{ features: ReadonlySet<string> } | null> };
}

/** `'gpu' in navigator` is not enough: an adapter can still be unavailable. */
async function probeWebGpu(): Promise<{ fp16: boolean } | null> {
  const gpu = (navigator as Navigator & GpuNavigator).gpu;
  if (!gpu) return null;
  try {
    const adapter = await gpu.requestAdapter();
    return adapter ? { fp16: adapter.features.has("shader-f16") } : null;
  } catch {
    return null;
  }
}

function toFloat32(tensor: Tensor): Float32Array {
  const data = (tensor.type === "float32" ? tensor : tensor.to("float32")).data;
  if (!(data instanceof Float32Array)) throw new SamError("decode_failed", "Unexpected model output.");
  return data;
}

function sizeOf(value: unknown): Size {
  if (Array.isArray(value) && typeof value[0] === "number" && typeof value[1] === "number") {
    return { height: value[0], width: value[1] };
  }
  throw new SamError("encode_failed", "Unexpected processor output.");
}

function wrap(model: SamModel, processor: Processor, backend: SamBackend): LoadedSam {
  const session: unknown = model.sessions["prompt_encoder_mask_decoder"];
  const inputNames =
    typeof session === "object" && session !== null && "inputNames" in session && Array.isArray(session.inputNames)
      ? session.inputNames
      : [];

  return {
    backend,
    acceptsBoxes: inputNames.includes("input_boxes"),
    async encode(pixels) {
      const image = new RawImage(pixels.data, pixels.width, pixels.height, 4);
      const inputs: unknown = await processor(image);
      if (typeof inputs !== "object" || inputs === null || !("pixel_values" in inputs)) {
        throw new SamError("encode_failed", "Unexpected processor output.");
      }
      const { pixel_values, original_sizes, reshaped_input_sizes } = inputs as Record<string, unknown>;
      if (!(pixel_values instanceof Tensor) || !Array.isArray(original_sizes) || !Array.isArray(reshaped_input_sizes)) {
        throw new SamError("encode_failed", "Unexpected processor output.");
      }
      const embeddings = await model.get_image_embeddings({ pixel_values });
      pixel_values.dispose();
      return { embeddings, original: sizeOf(original_sizes[0]), reshaped: sizeOf(reshaped_input_sizes[0]) };
    },
    async decode(feeds) {
      const output: unknown = await model(feeds);
      if (typeof output !== "object" || output === null) throw new SamError("decode_failed", "No model output.");
      const { iou_scores, pred_masks } = output as Record<string, unknown>;
      if (!(iou_scores instanceof Tensor) || !(pred_masks instanceof Tensor)) {
        throw new SamError("decode_failed", "Unexpected model output.");
      }
      return { scores: toFloat32(iou_scores), masks: toFloat32(pred_masks), dims: pred_masks.dims };
    },
  };
}

async function fromPretrained(
  modelId: string,
  device: SamBackend,
  dtype: DataType,
  onProgress: (fraction: number) => void,
): Promise<SamModel> {
  const model = await SamModel.from_pretrained(modelId, {
    device,
    dtype,
    progress_callback: (info: ProgressInfo) => {
      if (info.status === "progress_total") onProgress(Math.min(1, Math.max(0, info.progress / 100)));
    },
  });
  // from_pretrained is typed as the base class but returns an instance of `this`.
  return model as SamModel;
}

/** Loads SlimSAM on WebGPU when usable (fp16 if supported), else WASM (8-bit quantized). */
export async function loadSam(modelId: string, onProgress: (fraction: number) => void): Promise<LoadedSam> {
  if (typeof WebAssembly === "undefined") {
    throw new SamError("unsupported", "This browser can't run the segmentation model.");
  }
  try {
    const processor = await AutoProcessor.from_pretrained(modelId);
    const gpu = await probeWebGpu();
    if (gpu) {
      try {
        const model = await fromPretrained(modelId, "webgpu", gpu.fp16 ? "fp16" : "fp32", onProgress);
        return wrap(model, processor, "webgpu");
      } catch {
        // WebGPU is exposed but unusable (driver, blocklist, missing op): use WASM.
      }
    }
    const model = await fromPretrained(modelId, "wasm", "q8", onProgress);
    return wrap(model, processor, "wasm");
  } catch (error) {
    if (error instanceof SamError) throw error;
    throw new SamError("load_failed", "The segmentation model couldn't be downloaded. Check your connection and try again.");
  }
}

export { Tensor };
