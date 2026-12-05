import { describe, expect, it } from "vitest";
import { JPEG_BASE64, PNG_BASE64, renderBody } from "../test-utils/fixtures.js";
import { parseBase64Image, toDataUrl } from "./image-data.js";
import { HttpError } from "./http-error.js";
import { detectRequestSchema, parseBody, renderRequestSchema } from "./schemas.js";

describe("parseBase64Image", () => {
  it("accepts bare base64 and data URLs and sniffs the real type", () => {
    expect(parseBase64Image(JPEG_BASE64)).toEqual({ base64: JPEG_BASE64, mimeType: "image/jpeg" });
    // The declared type in the data URL is ignored: the bytes say PNG.
    expect(parseBase64Image(`data:image/jpeg;base64,${PNG_BASE64}`)?.mimeType).toBe("image/png");
  });

  it("detects WebP", () => {
    const webp = Buffer.from("RIFF\u0000\u0000\u0000\u0000WEBPVP8 ____", "latin1").toString("base64");
    expect(parseBase64Image(webp)?.mimeType).toBe("image/webp");
  });

  it("rejects non-images and broken base64", () => {
    expect(parseBase64Image(Buffer.from("hello world, not an image").toString("base64"))).toBeNull();
    expect(parseBase64Image("@@@not-base64@@@")).toBeNull();
    expect(parseBase64Image("")).toBeNull();
  });

  it("round-trips to a data URL", () => {
    const image = parseBase64Image(JPEG_BASE64);
    expect(image && toDataUrl(image)).toBe(`data:image/jpeg;base64,${JPEG_BASE64}`);
  });
});

describe("request schemas", () => {
  it("parses a valid render body (mask optional, variant optional)", () => {
    const body = parseBody(renderRequestSchema, {
      ...renderBody,
      assignments: [{ ...renderBody.assignments[0], variantName: undefined }],
    });
    expect(body.mask).toBeNull();
    expect(body.image.mimeType).toBe("image/jpeg");
    expect(body.assignments[0]?.variantName).toBeNull();
  });

  it("requires the mask to be a PNG", () => {
    expect(() => parseBody(renderRequestSchema, { ...renderBody, mask: JPEG_BASE64 })).toThrow(/mask/);
    expect(parseBody(renderRequestSchema, { ...renderBody, mask: PNG_BASE64 }).mask?.mimeType).toBe("image/png");
  });

  it("cleans text that goes into the prompt", () => {
    const body = parseBody(renderRequestSchema, {
      ...renderBody,
      assignments: [{ ...renderBody.assignments[0], regionLabel: "  Wall\n\t 1 " }],
    });
    expect(body.assignments[0]?.regionLabel).toBe("Wall 1");
  });

  it("throws a 400 HttpError that names the bad field", () => {
    const call = () =>
      parseBody(renderRequestSchema, {
        ...renderBody,
        assignments: [{ ...renderBody.assignments[0], regionType: "chimney" }],
      });
    expect(call).toThrow(HttpError);
    expect(call).toThrow(/assignments\.0\.regionType/);
  });

  it("rejects empty assignments and bad sizes", () => {
    expect(() => parseBody(renderRequestSchema, { ...renderBody, assignments: [] })).toThrow(/assignments/);
    expect(() => parseBody(detectRequestSchema, { image: JPEG_BASE64, width: 0, height: 10 })).toThrow(/width/);
  });
});
