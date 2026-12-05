import {
  createPixels,
  mixColors,
  putPixel,
  randomBetween,
  reliefShade,
  scaleColor,
  tileableNoise,
  type Rgb,
  type Rng,
} from "./procedural";
import type { GeneratedTexture } from "./texture-types";

const MORTAR_GREY: Rgb = { r: 198, g: 192, b: 181 };

/**
 * Brick-look wall tiles (1 x 2 ft tiles printed with 8" x 3" bricks in
 * running bond) at 48 px/ft. The 8 x 4 ft repeat keeps colour variation
 * from looking periodic on a typical wall.
 */
export function generateBrick(color: Rgb, rng: Rng): GeneratedTexture {
  const W = 384;
  const H = 192;
  const BRICK_W = 32;
  const BRICK_H = 12;
  const JOINT = 2;
  const cols = W / BRICK_W;
  const rows = H / BRICK_H;
  const pixels = createPixels(W, H);

  const burnt = mixColors(scaleColor(color, 0.7), { r: 70, g: 40, b: 32 }, 0.3);
  const bricks = Array.from({ length: rows * cols }, () => ({
    shade: randomBetween(rng, 0.84, 1.1),
    burn: rng() < 0.25 ? randomBetween(rng, 0.25, 0.6) : randomBetween(rng, 0, 0.15),
  }));
  const mortar = mixColors(MORTAR_GREY, color, 0.12);
  const grain = tileableNoise(W, H, rng, { cellsX: 96, cellsY: 48, octaves: 2 });
  const blotch = tileableNoise(W, H, rng, { cellsX: 24, cellsY: 12, octaves: 3 });

  for (let y = 0; y < H; y++) {
    const row = Math.floor(y / BRICK_H);
    const yIn = y % BRICK_H;
    const offset = (row % 2) * (BRICK_W / 2);
    for (let x = 0; x < W; x++) {
      const i = y * W + x;
      const xs = (x + offset) % W;
      const xIn = xs % BRICK_W;
      if (yIn >= BRICK_H - JOINT || xIn >= BRICK_W - JOINT) {
        // Recessed mortar: the row right under a brick sits in its shadow.
        const shadow = yIn === BRICK_H - JOINT ? 0.78 : 1;
        putPixel(pixels, x, y, mortar, (0.9 + 0.16 * grain[i]) * shadow);
        continue;
      }
      const brick = bricks[row * cols + Math.floor(xs / BRICK_W)];
      let shade = brick.shade * (0.88 + 0.22 * blotch[i]) * (0.94 + 0.12 * grain[i]);
      if (yIn === 0) shade *= 1.08;
      else if (yIn === BRICK_H - JOINT - 1) shade *= 0.9;
      putPixel(pixels, x, y, mixColors(color, burnt, brick.burn), shade);
    }
  }
  return { pixels, realSizeFt: { w: W / 48, h: H / 48 }, fit: "tile" };
}

/** Large-format porcelain wall tiles, 2 x 1 ft, stack bond, thin light grout. */
export function generatePorcelain(color: Rgb, rng: Rng): GeneratedTexture {
  const SIZE = 192; // 4 x 4 ft at 48 px/ft
  const TILE_W = 96;
  const TILE_H = 48;
  const GROUT = 2;
  const pixels = createPixels(SIZE, SIZE);
  const tileShades = Array.from({ length: (SIZE / TILE_W) * (SIZE / TILE_H) }, () =>
    randomBetween(rng, 0.95, 1.05),
  );
  const grout = mixColors(color, { r: 226, g: 223, b: 216 }, 0.55);
  const cloud = tileableNoise(SIZE, SIZE, rng, { cellsX: 4, cellsY: 4, octaves: 4 });

  for (let y = 0; y < SIZE; y++) {
    const yIn = y % TILE_H;
    for (let x = 0; x < SIZE; x++) {
      const xIn = x % TILE_W;
      if (xIn >= TILE_W - GROUT || yIn >= TILE_H - GROUT) {
        putPixel(pixels, x, y, grout, 0.97 + 0.04 * rng());
        continue;
      }
      const tile = Math.floor(y / TILE_H) * (SIZE / TILE_W) + Math.floor(x / TILE_W);
      // Soft diagonal sheen across each tile plus fine speckle.
      const sheen = 1 + 0.04 * (xIn / TILE_W - yIn / TILE_H);
      let shade = tileShades[tile] * sheen * (0.96 + 0.08 * cloud[y * SIZE + x]);
      const speck = rng();
      if (speck < 0.04) shade *= 0.94;
      else if (speck > 0.985) shade *= 1.05;
      if (xIn === 0 || yIn === 0) shade *= 1.04;
      else if (xIn === TILE_W - GROUT - 1 || yIn === TILE_H - GROUT - 1) shade *= 0.92;
      putPixel(pixels, x, y, color, shade);
    }
  }
  return { pixels, realSizeFt: { w: 4, h: 4 }, fit: "tile" };
}

/**
 * Ledgestone: dry-stacked thin strips (1.5" to 4" tall, 6" to 24" long)
 * with deep dark gaps; each piece protrudes a little (bevel light).
 */
export function generateLedgestone(color: Rgb, rng: Rng): GeneratedTexture {
  const SIZE = 256; // 4 x 4 ft at 64 px/ft
  const GAP = 2;
  const pixels = createPixels(SIZE, SIZE);
  const gapColor = scaleColor(color, 0.22);
  const accent = mixColors(color, { r: 150, g: 120, b: 95 }, 0.45);
  const rough = tileableNoise(SIZE, SIZE, rng, { cellsX: 12, cellsY: 64, octaves: 3 });
  const pieceAt = new Int32Array(SIZE);

  let y0 = 0;
  while (y0 < SIZE) {
    let rowH = Math.round(randomBetween(rng, 8, 22));
    if (SIZE - (y0 + rowH) < 8) rowH = SIZE - y0;
    const pieceCount = layoutRowPieces(rng, SIZE, pieceAt);
    const looks = Array.from({ length: pieceCount }, () => ({
      shade: randomBetween(rng, 0.72, 1.12),
      tint: rng() < 0.3 ? randomBetween(rng, 0.3, 0.8) : 0,
      depth: rng(),
    }));

    for (let y = y0; y < y0 + rowH; y++) {
      const yIn = y - y0;
      for (let x = 0; x < SIZE; x++) {
        const piece = pieceAt[x];
        const isGap = yIn >= rowH - GAP || piece < 0;
        if (isGap) {
          putPixel(pixels, x, y, gapColor, 0.8 + 0.4 * rough[y * SIZE + x]);
          continue;
        }
        const look = looks[piece];
        let shade = look.shade * reliefShade(rough, SIZE, SIZE, x, y, 0.9);
        if (yIn < 2) shade *= 1 + 0.15 * look.depth;
        else if (yIn >= rowH - GAP - 2) shade *= 1 - 0.3 * look.depth;
        putPixel(pixels, x, y, mixColors(color, accent, look.tint), shade);
      }
    }
    y0 += rowH;
  }
  return { pixels, realSizeFt: { w: 4, h: 4 }, fit: "tile" };
}

/**
 * Splits a circular row of `length` px into pieces of 32..128 px separated by
 * 2 px gaps. Fills `pieceAt[x]` with the piece index, or -1 for gaps, and
 * returns the number of pieces.
 */
function layoutRowPieces(rng: Rng, length: number, pieceAt: Int32Array): number {
  const start = Math.floor(rng() * length);
  const ends: number[] = [];
  let pos = 0;
  while (pos < length) {
    let pieceLen = Math.round(randomBetween(rng, 32, 128));
    if (length - (pos + pieceLen) < 32) pieceLen = length - pos;
    pos += pieceLen;
    ends.push(pos);
  }

  let piece = 0;
  for (let k = 0; k < length; k++) {
    while (k >= ends[piece]) piece++;
    const x = (start + k) % length;
    pieceAt[x] = k >= ends[piece] - 2 ? -1 : piece;
  }
  return ends.length;
}
