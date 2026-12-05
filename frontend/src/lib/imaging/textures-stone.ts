import {
  createPixels,
  mixColors,
  putPixel,
  randomBetween,
  reliefShade,
  scaleColor,
  smoothstep,
  tileableNoise,
  type NoiseOptions,
  type Rgb,
  type Rng,
} from "./procedural";
import type { GeneratedTexture } from "./texture-types";

interface StoneStyle {
  /** jittered grid of n x n stones over the texture */
  stonesPerSide: number;
  /** < 1 makes stones wider than tall */
  stretchX: number;
  jointPx: number;
  jointDarkness: number;
  shadeRange: [number, number];
  accents: Rgb[];
  accentChance: number;
  surface: NoiseOptions;
  reliefStrength: number;
  grainAmount: number;
}

const PX_PER_FT = 48;
const SIZE = 384; // 8 x 8 ft, large enough that the repeat is hard to spot
const SEARCH = 2; // neighbour cells to scan; 2 is safe for full jitter

/**
 * Irregular stone cladding from a tileable Voronoi diagram: each cell is a
 * stone with its own tone; joints are drawn where a pixel is close to the
 * bisector between its two nearest sites (uniform joint width), with noisy,
 * anti-aliased edges and a darker bevel along each stone's rim.
 */
function generateVoronoiStone(color: Rgb, rng: Rng, style: StoneStyle): GeneratedTexture {
  const n = style.stonesPerSide;
  const cell = SIZE / n;
  const pixels = createPixels(SIZE, SIZE);
  const sites = new Float32Array(n * n * 2);
  for (let cy = 0; cy < n; cy++) {
    for (let cx = 0; cx < n; cx++) {
      sites[(cy * n + cx) * 2] = (cx + 0.5 + (rng() - 0.5) * 0.9) * cell;
      sites[(cy * n + cx) * 2 + 1] = (cy + 0.5 + (rng() - 0.5) * 0.9) * cell;
    }
  }
  const stones = Array.from({ length: n * n }, () => ({
    shade: randomBetween(rng, style.shadeRange[0], style.shadeRange[1]),
    color:
      rng() < style.accentChance
        ? mixColors(color, style.accents[Math.floor(rng() * style.accents.length)], randomBetween(rng, 0.25, 0.6))
        : color,
  }));

  const surface = tileableNoise(SIZE, SIZE, rng, style.surface);
  const edgeNoise = tileableNoise(SIZE, SIZE, rng, { cellsX: 36, cellsY: 36, octaves: 2 });
  const jointColor = scaleColor(color, style.jointDarkness);
  const halfJoint = style.jointPx / 2;
  const sx = style.stretchX;

  for (let y = 0; y < SIZE; y++) {
    const gy = Math.floor(y / cell);
    for (let x = 0; x < SIZE; x++) {
      const gx = Math.floor(x / cell);
      let d1 = Infinity;
      let d2 = Infinity;
      let id1 = 0;
      let p1x = 0, p1y = 0, p2x = 0, p2y = 0;

      for (let j = -SEARCH; j <= SEARCH; j++) {
        const iy = gy + j;
        const wrapY = iy < 0 ? -SIZE : iy >= n ? SIZE : 0;
        const cy = (iy + n) % n;
        for (let k = -SEARCH; k <= SEARCH; k++) {
          const ix = gx + k;
          const wrapX = ix < 0 ? -SIZE : ix >= n ? SIZE : 0;
          const id = cy * n + ((ix + n) % n);
          const px = (sites[id * 2] + wrapX) * sx;
          const py = sites[id * 2 + 1] + wrapY;
          const dx = (x + 0.5) * sx - px;
          const dy = y + 0.5 - py;
          const d = dx * dx + dy * dy;
          if (d < d1) {
            d2 = d1; p2x = p1x; p2y = p1y;
            d1 = d; p1x = px; p1y = py; id1 = id;
          } else if (d < d2) {
            d2 = d; p2x = px; p2y = py;
          }
        }
      }

      const i = y * SIZE + x;
      // Distance to the bisector of the two nearest sites, plus edge wobble.
      const siteGap = Math.hypot(p2x - p1x, p2y - p1y) || 1;
      const edgeDist = (d2 - d1) / (2 * siteGap) + (edgeNoise[i] - 0.5) * 3;
      const stoneMix = smoothstep(halfJoint - 0.75, halfJoint + 0.75, edgeDist);
      const stone = stones[id1];
      const bevel = 0.82 + 0.18 * smoothstep(halfJoint, halfJoint + 5, edgeDist);
      const grain = 1 - style.grainAmount / 2 + style.grainAmount * rng();
      const stoneShade = stone.shade * bevel * grain * reliefShade(surface, SIZE, SIZE, x, y, style.reliefStrength);
      const jointShade = 0.85 + 0.3 * surface[i];
      putPixel(
        pixels,
        x,
        y,
        mixColors(scaleColor(jointColor, jointShade), scaleColor(stone.color, stoneShade), stoneMix),
      );
    }
  }
  return { pixels, realSizeFt: { w: SIZE / PX_PER_FT, h: SIZE / PX_PER_FT }, fit: "tile" };
}

/** Slate: cool grey stones with rust / blue accents and horizontal cleft layers. */
export function generateSlate(color: Rgb, rng: Rng): GeneratedTexture {
  return generateVoronoiStone(color, rng, {
    stonesPerSide: 9,
    stretchX: 0.7,
    jointPx: 2.2,
    jointDarkness: 0.4,
    shadeRange: [0.8, 1.12],
    accents: [
      { r: 150, g: 104, b: 70 },
      { r: 78, g: 92, b: 108 },
      { r: 92, g: 104, b: 88 },
    ],
    accentChance: 0.3,
    surface: { cellsX: 10, cellsY: 60, octaves: 3, persistence: 0.6 },
    reliefStrength: 0.9,
    grainAmount: 0.05,
  });
}

/** Sandstone: warm, larger stones with cream / rose tints and sandy grain. */
export function generateSandstone(color: Rgb, rng: Rng): GeneratedTexture {
  return generateVoronoiStone(color, rng, {
    stonesPerSide: 7,
    stretchX: 0.8,
    jointPx: 2.5,
    jointDarkness: 0.45,
    shadeRange: [0.86, 1.1],
    accents: [
      { r: 228, g: 208, b: 172 },
      { r: 192, g: 140, b: 110 },
      { r: 150, g: 112, b: 76 },
    ],
    accentChance: 0.55,
    surface: { cellsX: 12, cellsY: 24, octaves: 4, persistence: 0.55 },
    reliefStrength: 0.45,
    grainAmount: 0.1,
  });
}
