import type { RegionMeasurement } from "@/lib/estimation/area";
import type { PixelBuffer } from "@/types/geometry";
import type { QualityReport } from "./quality";
import type {
  ImagingMessageType,
  ImagingPayload,
  ImagingResponse,
  ImagingResult,
  MeasurePayload,
  RenderLayerPayload,
  RenderLayerResult,
} from "./worker-protocol";

/**
 * Browser-only client for workers/imaging.worker.ts: a lazily created
 * singleton module worker with promise-based, id-matched requests.
 */

export class ImagingWorkerError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ImagingWorkerError";
  }
}

interface Pending {
  resolve: (result: ImagingResult) => void;
  reject: (error: Error) => void;
}

let worker: Worker | null = null;
let nextId = 1;
const pending = new Map<number, Pending>();

function rejectAll(error: Error): void {
  for (const entry of pending.values()) entry.reject(error);
  pending.clear();
}

function settle(response: ImagingResponse): void {
  const entry = pending.get(response.id);
  if (!entry) return; // already rejected (worker reset) or unknown
  pending.delete(response.id);
  if (response.ok) entry.resolve(response.result);
  else entry.reject(new ImagingWorkerError(response.error));
}

function getWorker(): Worker {
  if (worker) return worker;
  if (typeof window === "undefined" || typeof Worker === "undefined") {
    throw new ImagingWorkerError("The imaging worker is only available in the browser.");
  }
  const created = new Worker(new URL("../../workers/imaging.worker.ts", import.meta.url), {
    type: "module",
  });
  created.addEventListener("message", (event: MessageEvent<ImagingResponse>) => settle(event.data));
  created.addEventListener("error", (event) => {
    event.preventDefault();
    // A crashed or unloadable worker cannot answer: fail everything and start
    // fresh on the next request.
    terminateImagingWorker(new ImagingWorkerError(event.message || "The imaging worker stopped unexpectedly."));
  });
  created.addEventListener("messageerror", () => {
    rejectAll(new ImagingWorkerError("Could not read a message from the imaging worker."));
  });
  worker = created;
  return created;
}

/**
 * Sends any typed request and resolves with its result. Buffers listed in
 * `transfer` are moved to the worker (unusable afterwards in this thread).
 */
export function sendImagingRequest<K extends ImagingMessageType>(
  type: K,
  payload: ImagingPayload<K>,
  transfer: Transferable[] = [],
): Promise<ImagingResult<K>> {
  return new Promise<ImagingResult<K>>((resolve, reject) => {
    const id = nextId++;
    try {
      const target = getWorker();
      // Safe: the worker answers request `id` with the result of the same `type`.
      pending.set(id, { resolve: resolve as (result: ImagingResult) => void, reject });
      target.postMessage({ ...payload, id, type }, transfer);
    } catch (error) {
      pending.delete(id);
      reject(error instanceof Error ? error : new ImagingWorkerError(String(error)));
    }
  });
}

/** Photo quality checks; `pixels` is copied, so the caller keeps its buffer. */
export function runQualityCheck(
  pixels: PixelBuffer,
  original: { width: number; height: number },
): Promise<QualityReport> {
  return sendImagingRequest("quality", { pixels, original });
}

/**
 * Renders one region's material layer in the worker (texture generated and
 * cached there). Inputs are copied; the returned layer is transferred.
 */
export function renderRegionLayerInWorker(params: RenderLayerPayload): Promise<RenderLayerResult> {
  return sendImagingRequest("renderLayer", params);
}

/** Real-world measurements of every accepted region (masks are decoded in the worker). */
export function measureRegionsInWorker(payload: MeasurePayload): Promise<RegionMeasurement[]> {
  return sendImagingRequest("measure", payload);
}

/** Stops the worker and rejects pending requests; the next call starts a new one. */
export function terminateImagingWorker(
  reason: Error = new ImagingWorkerError("The imaging worker was terminated."),
): void {
  worker?.terminate();
  worker = null;
  rejectAll(reason);
}
