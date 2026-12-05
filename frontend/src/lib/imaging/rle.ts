import type { BinaryMask } from "@/types/geometry";
import type { RLEMask } from "@/types/project";

/**
 * Run-length encoding for binary masks (row-major).
 * `counts` alternates 0-runs and 1-runs and always starts with a 0-run,
 * so a mask whose first pixel is set starts with `counts[0] === 0`.
 * Any non-zero mask value is treated as 1.
 */
export function encodeRLE(mask: BinaryMask): RLEMask {
  const { width, height, data } = mask;
  const size = width * height;
  const counts: number[] = [];

  let current = 0;
  let run = 0;
  for (let i = 0; i < size; i++) {
    const value = data[i] === 0 ? 0 : 1;
    if (value === current) {
      run++;
    } else {
      counts.push(run);
      current = value;
      run = 1;
    }
  }
  counts.push(run);

  return { width, height, counts };
}

/** Decodes an RLE mask. Throws if the runs do not add up to width * height. */
export function decodeRLE(rle: RLEMask): BinaryMask {
  const { width, height, counts } = rle;
  const size = width * height;
  const data = new Uint8Array(size);

  let offset = 0;
  for (let k = 0; k < counts.length; k++) {
    const run = counts[k];
    if (run < 0 || !Number.isInteger(run) || offset + run > size) {
      throw new RangeError(`Invalid RLE mask: run ${k} overflows ${width}x${height}`);
    }
    // Odd-indexed runs are the 1-runs.
    if (k % 2 === 1) data.fill(1, offset, offset + run);
    offset += run;
  }
  if (offset !== size) {
    throw new RangeError(`Invalid RLE mask: runs cover ${offset} of ${size} pixels`);
  }

  return { width, height, data };
}

/** Number of set pixels, computed without decoding. */
export function rlePixelCount(rle: RLEMask): number {
  let total = 0;
  for (let k = 1; k < rle.counts.length; k += 2) total += rle.counts[k];
  return total;
}
