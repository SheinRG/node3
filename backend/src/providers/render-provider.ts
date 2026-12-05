import type { RenderConfig, RenderProviderName } from "../config.js";
import type { Base64Image } from "../lib/image-data.js";
import { createGeminiRenderProvider } from "./gemini.js";
import { createReplicateRenderProvider } from "./replicate.js";

/** What every AI render provider receives. */
export interface RenderInput {
  image: Base64Image;
  /** PNG mask, white = area to change. Same pixel size as `image`. */
  mask: Base64Image | null;
  width: number;
  height: number;
  /** Built by lib/render-prompt.ts from the region -> material assignments. */
  prompt: string;
}

export interface RenderOutput {
  /** Bare base64 (no data: prefix). */
  image: string;
  mimeType: string;
  provider: RenderProviderName;
  model: string;
}

export interface RenderProvider {
  name: RenderProviderName;
  model: string;
  /** true when the provider edits only the masked area (and therefore needs a mask). */
  usesMask: boolean;
  render(input: RenderInput, signal: AbortSignal): Promise<RenderOutput>;
}

export function createRenderProvider(config: RenderConfig, timeoutMs: number): RenderProvider {
  switch (config.provider) {
    case "gemini":
      return createGeminiRenderProvider({ apiKey: config.apiKey, model: config.model });
    case "replicate":
      return createReplicateRenderProvider({
        apiToken: config.apiToken,
        model: config.model,
        timeoutMs,
      });
  }
}
