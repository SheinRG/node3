/**
 * 3x3 homography as a flat row-major array of 9 numbers:
 *   [h0 h1 h2
 *    h3 h4 h5
 *    h6 h7 h8]
 *
 * In this project H always maps IMAGE pixels -> RECTIFIED facade pixels
 * (the facade seen straight on). H = identity when perspective is skipped.
 */
export type Mat3 = readonly [
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
];

export const IDENTITY_MAT3: Mat3 = [1, 0, 0, 0, 1, 0, 0, 0, 1];

/** A binary mask held in memory: 1 = inside, 0 = outside, row-major. */
export interface BinaryMask {
  width: number;
  height: number;
  data: Uint8Array;
}

/** Plain RGBA pixel buffer, works in workers and in Node tests. */
export interface PixelBuffer {
  width: number;
  height: number;
  data: Uint8ClampedArray;
}
