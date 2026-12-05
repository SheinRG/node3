/**
 * Imaging Web Worker (module worker): photo quality checks and per-region
 * material layers, off the main thread. All logic lives in
 * lib/imaging/worker-handlers.ts; this file only wires up messaging.
 * Create it through lib/imaging/worker-client.ts.
 */
import { handleImagingRequest } from "@/lib/imaging/worker-handlers";
import type { ImagingRequest } from "@/lib/imaging/worker-protocol";

self.addEventListener("message", (event: MessageEvent<ImagingRequest>) => {
  const { response, transfer } = handleImagingRequest(event.data);
  self.postMessage(response, { transfer });
});
