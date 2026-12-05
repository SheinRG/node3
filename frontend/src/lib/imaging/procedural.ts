import type { PixelBuffer } from "@/types/geometry";

/** Building blocks for procedural textures: seeded PRNG, tileable noise, colors. */

export type Rng = () => number;

/** mulberry32: tiny seeded PRNG returning floats in [0, 1). */
export function createRng(seed: number): Rng {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** FNV-1a string hash, used to derive stable seeds from ids. */
export function hashString(text: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

export function randomBetween(rng: Rng, min: number, max: number): number {
  return min + (max - min) * rng();
}

export interface Rgb {
  r: number;
  g: number;
  b: number;
}

const FALLBACK_COLOR: Rgb = { r: 160, g: 156, b: 148 };

/** Parses #rgb / #rrggbb. Invalid input falls back to a neutral grey. */
export function parseHexColor(hex: string): Rgb {
  const match = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(hex.trim());
  if (!match) return FALLBACK_COLOR;
  let digits = match[1];
  if (digits.length === 3) digits = digits.replace(/./g, (d) => d + d);
  const value = parseInt(digits, 16);
  return { r: (value >> 16) & 255, g: (value >> 8) & 255, b: value & 255 };
}

export function scaleColor(c: Rgb, factor: number): Rgb {
  return { r: c.r * factor, g: c.g * factor, b: c.b * factor };
}

export function mixColors(a: Rgb, b: Rgb, t: number): Rgb {
  return { r: a.r + (b.r - a.r) * t, g: a.g + (b.g - a.g) * t, b: a.b + (b.b - a.b) * t };
}

export function createPixels(width: number, height: number): PixelBuffer {
  return { width, height, data: new Uint8ClampedArray(width * height * 4) };
}

/** Writes color * shade with the given alpha (the clamped array rounds/clamps). */
export function putPixel(px: PixelBuffer, x: number, y: number, c: Rgb, shade = 1, alpha = 255): void {
  const i = (y * px.width + x) * 4;
  px.data[i] = c.r * shade;
  px.data[i + 1] = c.g * shade;
  px.data[i + 2] = c.b * shade;
  px.data[i + 3] = alpha;
}

export function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.min(1, Math.max(0, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

export interface NoiseOptions {
  /** lattice cells across the width / height at the first octave */
  cellsX: number;
  cellsY: number;
  octaves?: number;
  /** amplitude falloff per octave */
  persistence?: number;
}

/**
 * Fractal value noise that wraps seamlessly over width x height (the lattice
 * wraps, so the texture tiles). Returns values in [0, 1], centred near 0.5.
 * Different cellsX / cellsY give stretched noise (wood grain, brushed metal).
 */
export function tileableNoise(width: number, height: number, rng: Rng, options: NoiseOptions): Float32Array {
  const { cellsX, cellsY, octaves = 4, persistence = 0.5 } = options;
  const out = new Float32Array(width * height);
  let amplitude = 1;
  let totalAmplitude = 0;

  for (let octave = 0; octave < octaves; octave++) {
    const cx = Math.max(1, Math.round(cellsX * 2 ** octave));
    const cy = Math.max(1, Math.round(cellsY * 2 ** octave));
    const lattice = new Float32Array(cx * cy);
    for (let i = 0; i < lattice.length; i++) lattice[i] = rng();

    for (let y = 0; y < height; y++) {
      const gy = (y / height) * cy;
      const y0 = Math.floor(gy);
      const ty = smoothstep(0, 1, gy - y0);
      const row0 = (y0 % cy) * cx;
      const row1 = ((y0 + 1) % cy) * cx;
      for (let x = 0; x < width; x++) {
        const gx = (x / width) * cx;
        const x0 = Math.floor(gx);
        const tx = smoothstep(0, 1, gx - x0);
        const c0 = x0 % cx;
        const c1 = (x0 + 1) % cx;
        const top = lattice[row0 + c0] + (lattice[row0 + c1] - lattice[row0 + c0]) * tx;
        const bottom = lattice[row1 + c0] + (lattice[row1 + c1] - lattice[row1 + c0]) * tx;
        out[y * width + x] += (top + (bottom - top) * ty) * amplitude;
      }
    }
    totalAmplitude += amplitude;
    amplitude *= persistence;
  }

  for (let i = 0; i < out.length; i++) out[i] /= totalAmplitude;
  return out;
}

/**
 * Fake relief lighting from a height field (light from the top-left):
 * returns a multiplier around 1. Wraps at the edges to stay tileable.
 */
export function reliefShade(
  heights: Float32Array,
  width: number,
  height: number,
  x: number,
  y: number,
  strength: number,
): number {
  const xa = (x - 1 + width) % width;
  const ya = (y - 1 + height) % height;
  const xb = (x + 1) % width;
  const yb = (y + 1) % height;
  return 1 + strength * (heights[ya * width + xa] - heights[yb * width + xb]);
}
