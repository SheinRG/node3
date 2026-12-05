import request from "supertest";
import { describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { createApp, type AppDeps } from "./app.js";
import { providerError } from "./lib/http-error.js";
import { createSupabaseVerifier } from "./lib/supabase-auth.js";
import type { Detector } from "./providers/detect.js";
import type { RenderInput, RenderProvider } from "./providers/render-provider.js";
import { fakeVerifier, JPEG_BASE64, PNG_BASE64, renderBody, SUPABASE_ENV, testConfig, VALID_TOKEN } from "./test-utils/fixtures.js";

const errorSchema = z.object({ error: z.looseObject({ code: z.string(), message: z.string() }) });
/** The { error } part of an error response, validated. */
const errorOf = (res: { body: unknown }) => errorSchema.parse(res.body).error;

const AUTH = { Authorization: `Bearer ${VALID_TOKEN}` };

function fakeRenderProvider(overrides: Partial<RenderProvider> = {}): RenderProvider & { inputs: RenderInput[] } {
  const inputs: RenderInput[] = [];
  return {
    name: "gemini",
    model: "test-image-model",
    usesMask: false,
    inputs,
    render: (input) => {
      inputs.push(input);
      return Promise.resolve({ image: "aGVsbG8=", mimeType: "image/png", provider: "gemini", model: "test-image-model" });
    },
    ...overrides,
  };
}

const fakeDetector: Detector = {
  model: "test-vision-model",
  detect: () => Promise.resolve([{ type: "window", box: [10, 20, 110, 220], point: [60, 120] }]),
};

/** App with AI features on (fake providers) unless a dep is overridden. */
function makeApp(deps: Partial<AppDeps> = {}) {
  return createApp({
    config: testConfig({ ...SUPABASE_ENV, RENDER_LIMIT_PER_HOUR: "2" }),
    verifyToken: fakeVerifier,
    renderProvider: fakeRenderProvider(),
    detector: fakeDetector,
    ...deps,
  });
}

describe("public routes", () => {
  it("GET /health", async () => {
    const res = await request(makeApp()).get("/health");
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ ok: true });
  });

  it("GET /api/capabilities reports everything off when nothing is configured", async () => {
    const app = createApp({ config: testConfig(), verifyToken: null, renderProvider: null, detector: null });
    const res = await request(app).get("/api/capabilities");
    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      render: { enabled: false, provider: "none", usesMask: false, limitPerHour: 5 },
      detect: { enabled: false, limitPerHour: 20 },
    });
  });

  it("GET /api/capabilities reports the configured provider", async () => {
    const res = await request(makeApp()).get("/api/capabilities");
    expect(res.body).toEqual({
      render: { enabled: true, provider: "gemini", usesMask: false, limitPerHour: 2 },
      detect: { enabled: true, limitPerHour: 20 },
    });
  });

  it("unknown routes return the JSON error shape", async () => {
    const res = await request(makeApp()).get("/nope");
    expect(res.status).toBe(404);
    expect(res.body).toEqual({ error: { code: "not_found", message: "No endpoint at GET /nope" } });
  });

  it("CORS allows only FRONTEND_ORIGIN", async () => {
    const allowed = await request(makeApp()).get("/health").set("Origin", "http://localhost:3000");
    expect(allowed.headers["access-control-allow-origin"]).toBe("http://localhost:3000");
    const blocked = await request(makeApp()).get("/health").set("Origin", "https://evil.example");
    expect(blocked.headers["access-control-allow-origin"]).toBeUndefined();
  });
});

describe("feature not configured", () => {
  it("POST /api/render and /api/detect answer 503 without providers", async () => {
    const app = createApp({ config: testConfig(), verifyToken: null, renderProvider: null, detector: null });
    for (const path of ["/api/render", "/api/detect"]) {
      const res = await request(app).post(path).set(AUTH).send(renderBody);
      expect(res.status).toBe(503);
      expect(errorOf(res).code).toBe("not_configured");
    }
  });

  it("answers 503 when Supabase is missing even if a provider exists", async () => {
    const res = await request(makeApp({ verifyToken: null })).post("/api/render").set(AUTH).send(renderBody);
    expect(res.status).toBe(503);
    expect(errorOf(res).code).toBe("not_configured");
  });
});

describe("auth", () => {
  it("401 without a token", async () => {
    const res = await request(makeApp()).post("/api/render").send(renderBody);
    expect(res.status).toBe(401);
    expect(res.body).toEqual({ error: { code: "unauthorized", message: "Please sign in to use this feature." } });
  });

  it("401 with an invalid token", async () => {
    const res = await request(makeApp()).post("/api/detect").set("Authorization", "Bearer nope").send({});
    expect(res.status).toBe(401);
  });

  it("401 from the real Supabase verifier for a malformed token (no network needed)", async () => {
    const verifyToken = createSupabaseVerifier(SUPABASE_ENV.SUPABASE_URL, SUPABASE_ENV.SUPABASE_ANON_KEY);
    const res = await request(makeApp({ verifyToken })).post("/api/render").set("Authorization", "Bearer not.a.jwt").send(renderBody);
    expect(res.status).toBe(401);
  });

  it("503 when the sign-in service cannot be reached", async () => {
    const verifyToken = () => Promise.resolve({ ok: false as const, reason: "unavailable" as const });
    const res = await request(makeApp({ verifyToken })).post("/api/render").set(AUTH).send(renderBody);
    expect(res.status).toBe(503);
    expect(errorOf(res).code).toBe("auth_unavailable");
  });
});

describe("POST /api/render", () => {
  it("returns the provider image and sends it the built prompt", async () => {
    const provider = fakeRenderProvider();
    const res = await request(makeApp({ renderProvider: provider })).post("/api/render").set(AUTH).send(renderBody);
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ image: "aGVsbG8=", mimeType: "image/png", provider: "gemini", model: "test-image-model" });
    expect(provider.inputs[0]?.prompt).toContain("wall → Terracotta exterior emulsion paint");
    expect(provider.inputs[0]?.image).toEqual({ base64: JPEG_BASE64, mimeType: "image/jpeg" });
    expect(provider.inputs[0]?.mask).toBeNull();
  });

  it("400 with a readable message for a bad body", async () => {
    const res = await request(makeApp()).post("/api/render").set(AUTH).send({ ...renderBody, image: "abc" });
    expect(res.status).toBe(400);
    expect(errorOf(res).code).toBe("invalid_request");
    expect(errorOf(res).message).toContain("image");
  });

  it("400 for invalid JSON and 413 for a body over 15 MB", async () => {
    const app = makeApp();
    const broken = await request(app).post("/api/render").set(AUTH).set("Content-Type", "application/json").send("{oops");
    expect(broken.status).toBe(400);
    expect(errorOf(broken).code).toBe("invalid_json");
    const huge = await request(app).post("/api/render").set(AUTH).send({ image: "A".repeat(16 * 1024 * 1024) });
    expect(huge.status).toBe(413);
    expect(errorOf(huge).code).toBe("payload_too_large");
  });

  it("requires a mask for mask-based providers", async () => {
    const app = makeApp({ renderProvider: fakeRenderProvider({ name: "replicate", usesMask: true }) });
    const missing = await request(app).post("/api/render").set(AUTH).send(renderBody);
    expect(missing.status).toBe(400);
    const withMask = await request(app).post("/api/render").set(AUTH).send({ ...renderBody, mask: PNG_BASE64 });
    expect(withMask.status).toBe(200);
  });

  it("429 with retryAfterSeconds after the hourly limit, then recovers", async () => {
    let now = 0;
    const app = makeApp({ now: () => now });
    for (let i = 0; i < 2; i++) {
      expect((await request(app).post("/api/render").set(AUTH).send(renderBody)).status).toBe(200);
    }
    const limited = await request(app).post("/api/render").set(AUTH).send(renderBody);
    expect(limited.status).toBe(429);
    expect(errorOf(limited)).toMatchObject({ code: "rate_limited", retryAfterSeconds: 3600 });
    expect(limited.headers["retry-after"]).toBe("3600");
    now += 60 * 60 * 1000;
    expect((await request(app).post("/api/render").set(AUTH).send(renderBody)).status).toBe(200);
  });

  it("502 when the provider fails", async () => {
    const renderProvider = fakeRenderProvider({ render: () => Promise.reject(providerError("Provider exploded")) });
    const res = await request(makeApp({ renderProvider })).post("/api/render").set(AUTH).send(renderBody);
    expect(res.status).toBe(502);
    expect(res.body).toEqual({ error: { code: "provider_error", message: "Provider exploded" } });
  });

  it("504 when the provider takes longer than AI_TIMEOUT_MS", async () => {
    const renderProvider = fakeRenderProvider({
      render: (_input, signal) =>
        new Promise((_resolve, reject) => signal.addEventListener("abort", () => reject(new Error("aborted")))),
    });
    const config = testConfig(SUPABASE_ENV, { aiTimeoutMs: 50 });
    const res = await request(makeApp({ renderProvider, config })).post("/api/render").set(AUTH).send(renderBody);
    expect(res.status).toBe(504);
    expect(errorOf(res).code).toBe("ai_timeout");
  });

  it("500 hides unexpected errors behind a generic message", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const renderProvider = fakeRenderProvider({ render: () => Promise.reject(new Error("secret detail")) });
    const res = await request(makeApp({ renderProvider })).post("/api/render").set(AUTH).send(renderBody);
    expect(res.status).toBe(500);
    expect(errorOf(res).code).toBe("internal_error");
    expect(JSON.stringify(res.body)).not.toContain("secret detail");
    vi.restoreAllMocks();
  });
});

describe("POST /api/detect", () => {
  it("returns detections from the detector", async () => {
    const res = await request(makeApp())
      .post("/api/detect")
      .set(AUTH)
      .send({ image: JPEG_BASE64, width: 800, height: 600 });
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ detections: [{ type: "window", box: [10, 20, 110, 220], point: [60, 120] }] });
  });
});
