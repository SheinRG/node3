import type { PixelBuffer } from "@/types/geometry";
import {
  SamError,
  type SamBackend,
  type SamMaskResult,
  type SamMessageType,
  type SamPayload,
  type SamPrompt,
  type SamResponse,
  type SamResult,
} from "./protocol";

/**
 * Browser-only client for workers/sam.worker.ts: a lazily created singleton
 * module worker with promise-based, id-matched requests. Masks come back
 * already cleaned (islands removed, holes filled) by the worker.
 */

interface Pending {
  type: SamMessageType;
  resolve: (result: SamResult) => void;
  reject: (error: Error) => void;
  onProgress?: (fraction: number) => void;
}

let worker: Worker | null = null;
let nextId = 1;
let currentKey: string | null = null;
const pending = new Map<number, Pending>();

function rejectWhere(error: Error, match: (entry: Pending) => boolean): void {
  for (const [id, entry] of pending) {
    if (!match(entry)) continue;
    pending.delete(id);
    entry.reject(error);
  }
}

function onMessage(response: SamResponse): void {
  const entry = pending.get(response.id);
  if (!entry) return; // cancelled or from a terminated worker
  if (response.kind === "progress") {
    entry.onProgress?.(response.progress);
    return;
  }
  pending.delete(response.id);
  if (response.ok) entry.resolve(response.result);
  else entry.reject(new SamError(response.code, response.message));
}

function getWorker(): Worker {
  if (worker) return worker;
  if (typeof window === "undefined" || typeof Worker === "undefined") {
    throw new SamError("unsupported", "Smart select needs a browser with Web Worker support.");
  }
  const created = new Worker(new URL("../../workers/sam.worker.ts", import.meta.url), { type: "module" });
  created.addEventListener("message", (event: MessageEvent<SamResponse>) => onMessage(event.data));
  created.addEventListener("error", (event) => {
    event.preventDefault();
    terminateSam(new SamError("worker_crashed", "Smart select stopped unexpectedly."));
  });
  worker = created;
  return created;
}

function send<K extends SamMessageType>(
  type: K,
  payload: SamPayload<K>,
  transfer: Transferable[] = [],
  onProgress?: (fraction: number) => void,
): Promise<SamResult<K>> {
  return new Promise<SamResult<K>>((resolve, reject) => {
    const id = nextId++;
    try {
      const target = getWorker();
      // Safe: the worker answers request `id` with the result of the same `type`.
      pending.set(id, { type, resolve: resolve as (result: SamResult) => void, reject, onProgress });
      target.postMessage({ ...payload, id, type }, transfer);
    } catch (error) {
      pending.delete(id);
      reject(error instanceof Error ? error : new SamError("unsupported", String(error)));
    }
  });
}

/** Downloads (or reads from cache) and initializes the model. Safe to call repeatedly. */
export async function loadSamModel(modelId: string, onProgress?: (fraction: number) => void): Promise<SamBackend> {
  const { backend } = await send("load", { modelId }, [], onProgress);
  return backend;
}

/** Computes the image embeddings once for `key`. The pixel buffer is transferred (unusable afterwards). */
export async function prepareImage(key: string, pixels: PixelBuffer): Promise<void> {
  currentKey = key;
  await send("prepare", { key, pixels }, [pixels.data.buffer]);
}

/** Decodes a mask for the most recently prepared image. */
export function segment(prompt: SamPrompt, options: { contours?: boolean } = {}): Promise<SamMaskResult> {
  if (!currentKey) return Promise.reject(new SamError("image_not_ready", "No photo has been analyzed yet."));
  return send("segment", { key: currentKey, prompt, contours: options.contours ?? false });
}

/** Rejects every pending `segment` request (their worker results are ignored). */
export function cancelSegments(): void {
  rejectWhere(new SamError("cancelled", "Cancelled."), (entry) => entry.type === "segment");
}

/** Stops the worker and rejects everything; the next call starts a fresh worker. */
export function terminateSam(reason: Error = new SamError("cancelled", "Smart select was stopped.")): void {
  worker?.terminate();
  worker = null;
  currentKey = null;
  rejectWhere(reason, () => true);
}
