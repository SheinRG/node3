import { describe, expect, it } from "vitest";
import { DEFAULT_MODELS, parseConfig } from "./config.js";
import { SUPABASE_ENV } from "./test-utils/fixtures.js";

describe("parseConfig", () => {
  it("starts with defaults and every AI feature off when no keys are set", () => {
    const config = parseConfig({});
    expect(config).toMatchObject({
      port: 4000,
      frontendOrigins: ["http://localhost:3000"],
      supabase: null,
      render: null,
      detect: null,
      limits: { renderPerHour: 5, detectPerHour: 20 },
      aiTimeoutMs: 60000,
    });
    expect(config.warnings.length).toBeGreaterThan(0);
  });

  it("treats empty values (KEY= in .env) as missing", () => {
    const config = parseConfig({ PORT: "", SUPABASE_URL: "  ", GEMINI_API_KEY: "", AI_RENDER_PROVIDER: "" });
    expect(config.port).toBe(4000);
    expect(config.supabase).toBeNull();
    expect(config.detect).toBeNull();
  });

  it("enables Gemini render and detect with the default models", () => {
    const config = parseConfig({ ...SUPABASE_ENV, AI_RENDER_PROVIDER: "Gemini", GEMINI_API_KEY: "g-key" });
    expect(config.render).toEqual({ provider: "gemini", apiKey: "g-key", model: DEFAULT_MODELS.geminiImage });
    expect(config.detect).toEqual({ apiKey: "g-key", model: DEFAULT_MODELS.geminiVision });
  });

  it("enables Replicate render with a custom model", () => {
    const config = parseConfig({
      ...SUPABASE_ENV,
      AI_RENDER_PROVIDER: "replicate",
      REPLICATE_API_TOKEN: "r-token",
      REPLICATE_INPAINT_MODEL: "owner/model",
    });
    expect(config.render).toEqual({ provider: "replicate", apiToken: "r-token", model: "owner/model" });
    expect(config.detect).toBeNull();
  });

  it("disables render (with a note) when the chosen provider has no key", () => {
    const config = parseConfig({ ...SUPABASE_ENV, AI_RENDER_PROVIDER: "replicate", GEMINI_API_KEY: "g-key" });
    expect(config.render).toBeNull();
    expect(config.detect).not.toBeNull();
    expect(config.warnings.join(" ")).toContain("REPLICATE_API_TOKEN");
  });

  it("disables all AI features without Supabase, even with AI keys", () => {
    const config = parseConfig({ AI_RENDER_PROVIDER: "gemini", GEMINI_API_KEY: "g-key" });
    expect(config.render).toBeNull();
    expect(config.detect).toBeNull();
  });

  it("parses a comma-separated origin list and trims trailing slashes", () => {
    const config = parseConfig({ FRONTEND_ORIGIN: "http://localhost:3000/, https://facade.example.com" });
    expect(config.frontendOrigins).toEqual(["http://localhost:3000", "https://facade.example.com"]);
  });

  it("reads numeric limits", () => {
    const config = parseConfig({ RENDER_LIMIT_PER_HOUR: "2", DETECT_LIMIT_PER_HOUR: "7", AI_TIMEOUT_MS: "30000" });
    expect(config.limits).toEqual({ renderPerHour: 2, detectPerHour: 7 });
    expect(config.aiTimeoutMs).toBe(30000);
  });

  it("fails fast with a readable message on malformed values", () => {
    expect(() => parseConfig({ PORT: "abc" })).toThrow(/PORT/);
    expect(() => parseConfig({ AI_RENDER_PROVIDER: "openai" })).toThrow(/AI_RENDER_PROVIDER/);
    expect(() => parseConfig({ SUPABASE_URL: "not a url" })).toThrow(/SUPABASE_URL/);
    expect(() => parseConfig({ FRONTEND_ORIGIN: "localhost:3000" })).toThrow(/FRONTEND_ORIGIN/);
  });
});
