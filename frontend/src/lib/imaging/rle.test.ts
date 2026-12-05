import { describe, expect, it } from "vitest";
import type { BinaryMask } from "@/types/geometry";
import { decodeRLE, encodeRLE, rlePixelCount } from "./rle";

function maskFrom(width: number, height: number, set: (x: number, y: number) => boolean): BinaryMask {
  const data = new Uint8Array(width * height);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) data[y * width + x] = set(x, y) ? 1 : 0;
  }
  return { width, height, data };
}

function expectRoundTrip(mask: BinaryMask) {
  const decoded = decodeRLE(encodeRLE(mask));
  expect(decoded.width).toBe(mask.width);
  expect(decoded.height).toBe(mask.height);
  expect(Array.from(decoded.data)).toEqual(Array.from(mask.data));
}

describe("encodeRLE / decodeRLE", () => {
  it("encodes an empty mask as a single 0-run", () => {
    const mask = maskFrom(4, 3, () => false);
    expect(encodeRLE(mask).counts).toEqual([12]);
    expectRoundTrip(mask);
  });

  it("encodes a full mask with a leading empty 0-run", () => {
    const mask = maskFrom(5, 2, () => true);
    expect(encodeRLE(mask).counts).toEqual([0, 10]);
    expectRoundTrip(mask);
  });

  it("round-trips a single pixel at the start, middle and end", () => {
    for (const index of [0, 7, 14]) {
      const mask = maskFrom(5, 3, (x, y) => y * 5 + x === index);
      expectRoundTrip(mask);
      expect(rlePixelCount(encodeRLE(mask))).toBe(1);
    }
    expect(encodeRLE(maskFrom(5, 3, (x, y) => y * 5 + x === 7)).counts).toEqual([7, 1, 7]);
  });

  it("round-trips odd sizes and random patterns", () => {
    let seed = 42;
    const random = () => {
      seed = (seed * 1103515245 + 12345) % 2147483648;
      return seed / 2147483648;
    };
    for (const [w, h] of [[1, 1], [7, 13], [31, 17], [1, 50]]) {
      const mask = maskFrom(w, h, () => random() > 0.6);
      expectRoundTrip(mask);
    }
  });

  it("treats any non-zero value as set", () => {
    const mask: BinaryMask = { width: 3, height: 1, data: new Uint8Array([0, 255, 7]) };
    expect(encodeRLE(mask).counts).toEqual([1, 2]);
  });

  it("rejects runs that do not cover the mask exactly", () => {
    expect(() => decodeRLE({ width: 2, height: 2, counts: [1, 2] })).toThrow(RangeError);
    expect(() => decodeRLE({ width: 2, height: 2, counts: [3, 2] })).toThrow(RangeError);
  });
});
