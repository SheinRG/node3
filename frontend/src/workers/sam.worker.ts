/**
 * SAM Web Worker (module worker): loads SlimSAM with Transformers.js,
 * encodes each photo once and decodes masks for click / box prompts.
 * Logic lives in lib/sam/sam-engine.ts; create it through lib/sam/sam-client.ts.
 * Requests run one at a time, in arrival order.
 */
import { createSamEngine } from "@/lib/sam/sam-engine";
import { SamError, type SamRequest, type SamResponse, type SamResult } from "@/lib/sam/protocol";

const engine = createSamEngine();
let queue: Promise<void> = Promise.resolve();

function post(response: SamResponse, transfer: Transferable[] = []): void {
  self.postMessage(response, { transfer });
}

async function run(request: SamRequest): Promise<{ result: SamResult; transfer: Transferable[] }> {
  switch (request.type) {
    case "load": {
      const backend = await engine.load(request.modelId, (progress) =>
        post({ kind: "progress", id: request.id, progress }),
      );
      return { result: { backend }, transfer: [] };
    }
    case "prepare":
      await engine.prepare(request.key, request.pixels);
      return { result: { key: request.key }, transfer: [] };
    case "segment": {
      const result = await engine.segment(request.key, request.prompt, request.contours);
      return { result, transfer: [result.mask.data.buffer] };
    }
  }
}

async function handle(request: SamRequest): Promise<void> {
  try {
    const { result, transfer } = await run(request);
    post({ kind: "result", id: request.id, ok: true, result }, transfer);
  } catch (error) {
    const known = error instanceof SamError;
    post({
      kind: "result",
      id: request.id,
      ok: false,
      code: known ? error.code : "decode_failed",
      message: known ? error.message : "Smart select hit an unexpected error.",
    });
  }
}

self.addEventListener("message", (event: MessageEvent<SamRequest>) => {
  const request = event.data;
  queue = queue.then(() => handle(request));
});
