import {
  createPixels,
  putPixel,
  reliefShade,
  smoothstep,
  tileableNoise,
  type Rgb,
  type Rng,
} from "./procedural";
import type { GeneratedTexture } from "./texture-types";

/** Paint: a solid color; the compositor's shading supplies the lighting. */
export function generateFlat(color: Rgb): GeneratedTexture {
  const pixels = createPixels(4, 4);
  for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) putPixel(pixels, x, y, color);
  return { pixels, realSizeFt: { w: 1, h: 1 }, fit: "tile" };
}

const FINISH_SIZE = 256; // 4 ft at 64 px/ft

/** Sand-faced finish: fine grain relief and faint mottling over the paint color. */
export function generateSand(color: Rgb, rng: Rng): GeneratedTexture {
  const size = FINISH_SIZE;
  const pixels = createPixels(size, size);
  const grain = tileableNoise(size, size, rng, { cellsX: 96, cellsY: 96, octaves: 2, persistence: 0.6 });
  const mottle = tileableNoise(size, size, rng, { cellsX: 3, cellsY: 3, octaves: 3 });

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = y * size + x;
      let shade = reliefShade(grain, size, size, x, y, 0.5) * (0.96 + 0.08 * mottle[i]);
      const speck = rng();
      if (speck < 0.05) shade *= 0.92;
      else if (speck > 0.97) shade *= 1.06;
      putPixel(pixels, x, y, color, shade);
    }
  }
  return { pixels, realSizeFt: { w: 4, h: 4 }, fit: "tile" };
}

/**
 * Skip-trowel stucco: flat-topped plaster splotches scattered over the base
 * coat (a noise field squashed into plateaus), lit from the top-left.
 */
export function generateStucco(color: Rgb, rng: Rng): GeneratedTexture {
  const size = 384; // 6 ft at 64 px/ft: splotches are big enough that a 4 ft repeat shows
  const pixels = createPixels(size, size);
  const field = tileableNoise(size, size, rng, { cellsX: 12, cellsY: 12, octaves: 3, persistence: 0.45 });
  const tone = tileableNoise(size, size, rng, { cellsX: 3, cellsY: 3, octaves: 3 });
  const plateaus = new Float32Array(field.length);
  for (let i = 0; i < field.length; i++) plateaus[i] = smoothstep(0.47, 0.6, field[i]);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = y * size + x;
      const relief = reliefShade(plateaus, size, size, x, y, 0.45);
      const shade = relief * (0.97 + 0.06 * tone[i]) * (1 + 0.025 * plateaus[i]) * (0.985 + 0.03 * rng());
      putPixel(pixels, x, y, color, shade);
    }
  }
  return { pixels, realSizeFt: { w: 6, h: 6 }, fit: "tile" };
}
