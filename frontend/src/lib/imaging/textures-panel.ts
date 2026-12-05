import {
  createPixels,
  mixColors,
  putPixel,
  randomBetween,
  scaleColor,
  tileableNoise,
  type Rgb,
  type Rng,
} from "./procedural";
import type { GeneratedTexture } from "./texture-types";

/**
 * ACP cladding: 8 x 4 ft sheets laid horizontally (2 x 2 sheets per repeat,
 * 24 px/ft) with a dark routed groove and a lit lip, plus a soft metallic
 * sheen across each sheet.
 */
export function generateAcp(color: Rgb, rng: Rng): GeneratedTexture {
  const PX_PER_FT = 24;
  const PANEL_W = 8 * PX_PER_FT;
  const PANEL_H = 4 * PX_PER_FT;
  const W = PANEL_W * 2;
  const H = PANEL_H * 2;
  const pixels = createPixels(W, H);
  const panelShades = Array.from({ length: 4 }, () => randomBetween(rng, 0.97, 1.03));
  const groove = scaleColor(color, 0.42);
  const ripple = tileableNoise(W, H, rng, { cellsX: 4, cellsY: 4, octaves: 3 });

  for (let y = 0; y < H; y++) {
    const yIn = y % PANEL_H;
    for (let x = 0; x < W; x++) {
      const xIn = x % PANEL_W;
      if (xIn < 2 || yIn < 2) {
        putPixel(pixels, x, y, groove);
        continue;
      }
      const panel = Math.floor(y / PANEL_H) * 2 + Math.floor(x / PANEL_W);
      const sheen = 1 + 0.06 * (0.5 - Math.abs(xIn / PANEL_W + yIn / PANEL_H - 1));
      let shade = panelShades[panel] * sheen * (0.985 + 0.03 * ripple[y * W + x]);
      if (xIn === 2 || yIn === 2) shade *= 1.12;
      else if (xIn === PANEL_W - 1 || yIn === PANEL_H - 1) shade *= 0.9;
      putPixel(pixels, x, y, color, shade);
    }
  }
  return { pixels, realSizeFt: { w: W / PX_PER_FT, h: H / PX_PER_FT }, fit: "tile" };
}

/**
 * Wood-look HPL: horizontal 6" planks with grooves, staggered end joints,
 * per-plank tone, warped growth rings and fine longitudinal streaks.
 */
export function generateWood(color: Rgb, rng: Rng): GeneratedTexture {
  const PX_PER_FT = 48;
  const W = 8 * PX_PER_FT;
  const H = 4 * PX_PER_FT;
  const PLANK_H = PX_PER_FT / 2;
  const GROOVE = 2;
  const pixels = createPixels(W, H);
  const dark = mixColors(scaleColor(color, 0.62), { r: 60, g: 36, b: 20 }, 0.25);
  const warp = tileableNoise(W, H, rng, { cellsX: 3, cellsY: 12, octaves: 3 });
  const streaks = tileableNoise(W, H, rng, { cellsX: 2, cellsY: 96, octaves: 2 });
  const grooveColor = scaleColor(color, 0.3);

  const planks = Array.from({ length: H / PLANK_H }, () => ({
    joint: Math.floor(rng() * W),
    tone: randomBetween(rng, 0.88, 1.1),
    ringFreq: randomBetween(rng, 0.5, 0.9),
    phase: rng() * Math.PI * 2,
  }));

  for (let y = 0; y < H; y++) {
    const plank = planks[Math.floor(y / PLANK_H)];
    const yIn = y % PLANK_H;
    for (let x = 0; x < W; x++) {
      const i = y * W + x;
      const fromJoint = (x - plank.joint + W) % W;
      if (yIn >= PLANK_H - GROOVE || fromJoint < 1) {
        putPixel(pixels, x, y, grooveColor);
        continue;
      }
      const rings = 0.5 + 0.5 * Math.sin(yIn * plank.ringFreq + warp[i] * 14 + plank.phase);
      const darkness = Math.min(1, 0.55 * rings ** 3 + 0.45 * streaks[i] ** 2);
      let shade = plank.tone * (0.97 + 0.06 * streaks[i]);
      if (yIn === 0) shade *= 1.08;
      putPixel(pixels, x, y, mixColors(color, dark, darkness * 0.7), shade);
    }
  }
  return { pixels, realSizeFt: { w: W / PX_PER_FT, h: H / PX_PER_FT }, fit: "tile" };
}
