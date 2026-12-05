import { z } from "zod";

/**
 * Server configuration, read once from environment variables.
 *
 * Rule: a MISSING key never crashes the server, it only disables the feature
 * that needs it (the reason ends up in `warnings`, printed at startup).
 * A key that is present but malformed (e.g. PORT=abc) is a real mistake and
 * fails fast with a readable message.
 */

export const DEFAULT_MODELS = {
  geminiImage: "gemini-nano-banana-2.1",
  geminiVision: "gemini-3.8-flash",
  replicateInpaint: "black-forest-labs/flux-fill-pro",
} as const;

export type RenderProviderName = "gemini" | "replicate";

export type RenderConfig =
  | { provider: "gemini"; apiKey: string; model: string }
  | { provider: "replicate"; apiToken: string; model: string };

export interface AppConfig {
  port: number;
  frontendOrigins: string[];
  /** null = AI render disabled */
  render: RenderConfig | null;
  /** null = auto-detect disabled */
  detect: { provider: "gemini" | "groq"; apiKey: string; model: string } | null;
  limits: { renderPerHour: number; detectPerHour: number };
  aiTimeoutMs: number;
  /** Human-readable notes about disabled features. */
  warnings: string[];
}

const envSchema = z.object({
  PORT: z.coerce.number().int().min(1).max(65535).default(4000),
  FRONTEND_ORIGIN: z.string().default("http://localhost:3000"),
  AI_RENDER_PROVIDER: z
    .string()
    .toLowerCase()
    .pipe(z.enum(["gemini", "replicate", "none"]))
    .default("none"),
  GEMINI_API_KEY: z.string().optional(),
  GEMINI_IMAGE_MODEL: z.string().default(DEFAULT_MODELS.geminiImage),
  GEMINI_VISION_MODEL: z.string().default(DEFAULT_MODELS.geminiVision),
  GROQ_API_KEY: z.string().optional(),
  GROQ_VISION_MODEL: z.string().default("qwen/qwen3.8-27b"),
  REPLICATE_API_TOKEN: z.string().optional(),
  REPLICATE_INPAINT_MODEL: z.string().default(DEFAULT_MODELS.replicateInpaint),
  RENDER_LIMIT_PER_HOUR: z.coerce.number().int().min(1).max(1000).default(5),
  DETECT_LIMIT_PER_HOUR: z.coerce.number().int().min(1).max(1000).default(20),
  AI_TIMEOUT_MS: z.coerce.number().int().min(5000).max(300000).default(60000),
});

const originSchema = z.url({ protocol: /^https?$/ });

/** Treat empty values (KEY= in .env) the same as missing ones. */
function cleanEnv(env: NodeJS.ProcessEnv): Record<string, string> {
  const cleaned: Record<string, string> = {};
  for (const [key, value] of Object.entries(env)) {
    const trimmed = value?.trim();
    if (trimmed) cleaned[key] = trimmed;
  }
  return cleaned;
}

function parseOrigins(raw: string): string[] {
  const origins = raw
    .split(",")
    .map((origin) => origin.trim().replace(/\/+$/, ""))
    .filter((origin) => origin.length > 0);
  for (const origin of origins) {
    if (!originSchema.safeParse(origin).success) {
      throw new Error(`FRONTEND_ORIGIN contains an invalid URL: "${origin}"`);
    }
  }
  return origins;
}

export function parseConfig(rawEnv: NodeJS.ProcessEnv): AppConfig {
  const parsed = envSchema.safeParse(cleanEnv(rawEnv));
  if (!parsed.success) {
    throw new Error(`Invalid environment variables:\n${z.prettifyError(parsed.error)}`);
  }
  const env = parsed.data;
  const warnings: string[] = [];

  let render: RenderConfig | null = null;
  if (env.AI_RENDER_PROVIDER === "gemini") {
    if (env.GEMINI_API_KEY) {
      render = { provider: "gemini", apiKey: env.GEMINI_API_KEY, model: env.GEMINI_IMAGE_MODEL };
    } else {
      warnings.push("AI_RENDER_PROVIDER is gemini but GEMINI_API_KEY is empty: AI render disabled.");
    }
  } else if (env.AI_RENDER_PROVIDER === "replicate") {
    if (env.REPLICATE_API_TOKEN) {
      render = {
        provider: "replicate",
        apiToken: env.REPLICATE_API_TOKEN,
        model: env.REPLICATE_INPAINT_MODEL,
      };
    } else {
      warnings.push(
        "AI_RENDER_PROVIDER is replicate but REPLICATE_API_TOKEN is empty: AI render disabled.",
      );
    }
  } else {
    warnings.push("AI_RENDER_PROVIDER is none: AI render disabled.");
  }

  let detect: AppConfig["detect"] = null;
  if (env.GEMINI_API_KEY) {
    detect = { provider: "gemini", apiKey: env.GEMINI_API_KEY, model: env.GEMINI_VISION_MODEL };
  } else if (env.GROQ_API_KEY) {
    detect = { provider: "groq", apiKey: env.GROQ_API_KEY, model: env.GROQ_VISION_MODEL };
  } else {
    warnings.push("No GEMINI_API_KEY or GROQ_API_KEY: auto-detect disabled.");
  }

  return {
    port: env.PORT,
    frontendOrigins: parseOrigins(env.FRONTEND_ORIGIN),
    render,
    detect,
    limits: {
      renderPerHour: env.RENDER_LIMIT_PER_HOUR,
      detectPerHour: env.DETECT_LIMIT_PER_HOUR,
    },
    aiTimeoutMs: env.AI_TIMEOUT_MS,
    warnings,
  };
}
