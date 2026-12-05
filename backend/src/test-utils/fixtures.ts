import type { AppConfig } from "../config.js";
import { parseConfig } from "../config.js";
import type { TokenVerifier } from "../lib/supabase-auth.js";

/** Tiny fake files: only the first bytes ("magic numbers") matter to the API. */
export const JPEG_BYTES = Buffer.from([0xff, 0xd8, 0xff, 0xe0, ...new Array<number>(20).fill(1)]);
export const PNG_BYTES = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, ...new Array<number>(16).fill(2)]);
export const JPEG_BASE64 = JPEG_BYTES.toString("base64");
export const PNG_BASE64 = PNG_BYTES.toString("base64");

export const SUPABASE_ENV = {
  SUPABASE_URL: "https://example-project.supabase.co",
  SUPABASE_ANON_KEY: "test-anon-key",
};

/** A config as if parsed from these env vars. */
export function testConfig(env: NodeJS.ProcessEnv = {}, overrides: Partial<AppConfig> = {}): AppConfig {
  return { ...parseConfig(env), ...overrides };
}

export const VALID_TOKEN = "valid-token";
export const USER_ID = "11111111-1111-4111-8111-111111111111";

/** Accepts only VALID_TOKEN, like a tiny fake Supabase. */
export const fakeVerifier: TokenVerifier = (token) =>
  Promise.resolve(
    token === VALID_TOKEN ? { ok: true, userId: USER_ID } : { ok: false, reason: "invalid" },
  );

export const renderBody = {
  image: `data:image/jpeg;base64,${JPEG_BASE64}`,
  width: 1600,
  height: 1200,
  assignments: [
    {
      regionType: "wall",
      regionLabel: "Wall 1",
      materialName: "Exterior emulsion paint",
      variantName: "Terracotta",
      category: "paint",
    },
  ],
};
