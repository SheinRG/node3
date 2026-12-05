/**
 * Helpers for images sent as base64 strings in JSON bodies.
 * Accepts both "data:image/jpeg;base64,AAAA..." and the bare "AAAA..." form.
 */

export type ImageMimeType = "image/jpeg" | "image/png" | "image/webp";

export interface Base64Image {
  /** Bare base64 payload, without any "data:" prefix. */
  base64: string;
  /** Detected from the file's first bytes, never trusted from the client. */
  mimeType: ImageMimeType;
}

const DATA_URL_PREFIX = /^data:[\w/+.-]+;base64,/i;
const BASE64_BODY = /^[A-Za-z0-9+/]+={0,2}$/;

/** Detects the real image format from its magic bytes. */
export function sniffImageType(bytes: Uint8Array): ImageMimeType | null {
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "image/jpeg";
  if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) {
    return "image/png";
  }
  const ascii = Buffer.from(bytes).toString("latin1");
  if (ascii.startsWith("RIFF") && ascii.slice(8, 12) === "WEBP") return "image/webp";
  return null;
}

/** Returns null when the string is not valid base64 of a JPEG, PNG or WebP image. */
export function parseBase64Image(input: string): Base64Image | null {
  const payload = input.trim().replace(DATA_URL_PREFIX, "").replace(/\s+/g, "");
  if (payload.length < 16 || payload.length % 4 !== 0 || !BASE64_BODY.test(payload)) {
    return null;
  }
  const mimeType = sniffImageType(Buffer.from(payload.slice(0, 24), "base64"));
  return mimeType ? { base64: payload, mimeType } : null;
}

export function toDataUrl(image: Base64Image): string {
  return `data:${image.mimeType};base64,${image.base64}`;
}
