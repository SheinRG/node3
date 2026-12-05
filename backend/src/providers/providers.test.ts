import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { HttpError } from "../lib/http-error.js";
import { JPEG_BASE64, JPEG_BYTES, PNG_BASE64 } from "../test-utils/fixtures.js";
import { createGeminiDetector } from "./detect.js";
import { createGeminiRenderProvider, extractImage } from "./gemini.js";
import { createReplicateRenderProvider, outputUrl, predictionRequest } from "./replicate.js";
import type { RenderInput } from "./render-provider.js";

const signal = new AbortController().signal;
const input: RenderInput = {
  image: { base64: JPEG_BASE64, mimeType: "image/jpeg" },
  mask: { base64: PNG_BASE64, mimeType: "image/png" },
  width: 800,
  height: 600,
  prompt: "Paint the walls",
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

let fetchMock: ReturnType<typeof vi.fn<typeof fetch>>;
beforeEach(() => {
  fetchMock = vi.fn<typeof fetch>();
  vi.stubGlobal("fetch", fetchMock);
  vi.spyOn(console, "error").mockImplementation(() => undefined);
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

/** The URL of the n-th fetch call. */
function sentUrl(call = 0): string {
  const url = fetchMock.mock.calls[call]?.[0];
  return url instanceof Request ? url.url : String(url);
}

/** The JSON body of the n-th fetch call. */
function sentBody(call = 0): unknown {
  const init = fetchMock.mock.calls[call]?.[1];
  return JSON.parse(typeof init?.body === "string" ? init.body : "null");
}

describe("Gemini render", () => {
  const imagePart = { inlineData: { mimeType: "image/png", data: "UkVOREVS" } };

  it("sends the photo + prompt and returns the image part", async () => {
    fetchMock.mockResolvedValueOnce(json({ candidates: [{ content: { parts: [{ text: "Here you go" }, imagePart] } }] }));
    const provider = createGeminiRenderProvider({ apiKey: "g-key", model: "img-model" });
    const output = await provider.render(input, signal);

    expect(output).toEqual({ image: "UkVOREVS", mimeType: "image/png", provider: "gemini", model: "img-model" });
    const init = fetchMock.mock.calls[0]?.[1];
    expect(sentUrl()).toBe("https://generativelanguage.googleapis.com/v1beta/models/img-model:generateContent");
    expect(init?.headers).toMatchObject({ "x-goog-api-key": "g-key" });
    expect(sentBody()).toMatchObject({
      contents: [{ parts: [{ text: "Paint the walls" }, { inlineData: { mimeType: "image/jpeg", data: JPEG_BASE64 } }] }],
      generationConfig: { responseModalities: ["TEXT", "IMAGE"] },
    });
  });

  it("ignores 'thought' images and explains safety blocks", () => {
    const thought = { ...imagePart, thought: true };
    expect(() => extractImage({ candidates: [{ content: { parts: [thought] } }] })).toThrow(/did not return an image/);
    expect(() => extractImage({ candidates: [{ finishReason: "IMAGE_SAFETY" }] })).toThrow(/safety filter/);
    expect(() => extractImage({ promptFeedback: { blockReason: "SAFETY" } })).toThrow(/safety filter/);
  });

  it("maps HTTP errors to a friendly 502", async () => {
    fetchMock.mockResolvedValueOnce(json({ error: { message: "quota" } }, 429));
    const provider = createGeminiRenderProvider({ apiKey: "g-key", model: "img-model" });
    const error = await provider.render(input, signal).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(HttpError);
    expect(error).toMatchObject({ status: 502, code: "provider_error", message: expect.stringContaining("busy") as string });
  });
});

describe("Gemini detector", () => {
  it("requests strict JSON and converts the answer to pixels", async () => {
    const answer = { detections: [{ type: "door", box_2d: [500, 250, 1000, 500], point_2d: [750, 375] }] };
    fetchMock.mockResolvedValueOnce(json({ candidates: [{ content: { parts: [{ text: JSON.stringify(answer) }] } }] }));
    const detector = createGeminiDetector({ apiKey: "g-key", model: "vision-model" });
    const detections = await detector.detect({ image: input.image, width: 800, height: 600 }, signal);

    expect(detections).toEqual([{ type: "door", box: [200, 300, 400, 600], point: [300, 450] }]);
    expect(sentBody()).toMatchObject({
      generationConfig: { responseMimeType: "application/json", responseJsonSchema: { required: ["detections"] } },
    });
  });

  it("502 when the model answers with something that is not JSON", async () => {
    fetchMock.mockResolvedValueOnce(json({ candidates: [{ content: { parts: [{ text: "Sorry!" }] } }] }));
    const detector = createGeminiDetector({ apiKey: "g-key", model: "vision-model" });
    await expect(detector.detect({ image: input.image, width: 800, height: 600 }, signal)).rejects.toMatchObject({
      status: 502,
    });
  });
});

describe("Replicate render", () => {
  it("builds official-model and pinned-version requests", () => {
    expect(predictionRequest("black-forest-labs/flux-fill-pro", { a: 1 })).toEqual({
      url: "https://api.replicate.com/v1/models/black-forest-labs/flux-fill-pro/predictions",
      body: { input: { a: 1 } },
    });
    expect(predictionRequest("someone/inpaint:0123456789abcdef0123", { a: 1 })).toEqual({
      url: "https://api.replicate.com/v1/predictions",
      body: { version: "0123456789abcdef0123", input: { a: 1 } },
    });
    expect(() => predictionRequest("not a model", {})).toThrow(HttpError);
  });

  it("accepts a single output URL or a list", () => {
    expect(outputUrl("https://replicate.delivery/a.jpg")).toBe("https://replicate.delivery/a.jpg");
    expect(outputUrl(["https://replicate.delivery/b.jpg"])).toBe("https://replicate.delivery/b.jpg");
    expect(() => outputUrl(null)).toThrow(HttpError);
    expect(() => outputUrl("http://insecure.example/c.jpg")).toThrow(HttpError);
  });

  it("creates a prediction with Prefer: wait, polls until done and downloads the image", async () => {
    fetchMock
      .mockResolvedValueOnce(json({ id: "p1", status: "processing" }, 201))
      .mockResolvedValueOnce(json({ id: "p1", status: "succeeded", output: "https://replicate.delivery/out.jpg" }))
      .mockResolvedValueOnce(new Response(JPEG_BYTES));
    const provider = createReplicateRenderProvider({ apiToken: "r-token", model: "black-forest-labs/flux-fill-pro", timeoutMs: 60000, pollIntervalMs: 1 });
    const output = await provider.render(input, signal);

    expect(output).toEqual({ image: JPEG_BASE64, mimeType: "image/jpeg", provider: "replicate", model: "black-forest-labs/flux-fill-pro" });
    expect(fetchMock.mock.calls[0]?.[1]?.headers).toMatchObject({ authorization: "Bearer r-token", prefer: "wait", "cancel-after": "60s" });
    expect(sentBody()).toEqual({
      input: {
        prompt: "Paint the walls",
        image: `data:image/jpeg;base64,${JPEG_BASE64}`,
        mask: `data:image/png;base64,${PNG_BASE64}`,
        output_format: "jpg",
      },
    });
    expect(sentUrl(1)).toBe("https://api.replicate.com/v1/predictions/p1");
  });

  it("502 when the prediction fails", async () => {
    fetchMock.mockResolvedValueOnce(json({ id: "p2", status: "failed", error: "NSFW" }, 201));
    const provider = createReplicateRenderProvider({ apiToken: "r-token", model: "a/b", timeoutMs: 60000 });
    await expect(provider.render(input, signal)).rejects.toMatchObject({ status: 502, code: "provider_error" });
  });
});
