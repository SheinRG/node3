import type { PixelBuffer } from "@/types/geometry";
import {
  createPixels,
  mixColors,
  putPixel,
  smoothstep,
  tileableNoise,
  type Rgb,
  type Rng,
} from "./procedural";
import type { GeneratedTexture } from "./texture-types";

/**
 * Railing textures cover one railing height (3.5 ft) and are stretched over
 * the region height by the compositor ("region-height" fit), so the top rail
 * always lands on the region's top edge. Gaps are fully transparent.
 */
const RAILING_HEIGHT_FT = 3.5;
const WHITE: Rgb = { r: 255, g: 255, b: 255 };

/** Cross-section shading of a round tube: t in [0, 1] across its width. */
function tubeShade(t: number): { shade: number; specular: number } {
  const curve = Math.sin(Math.PI * t);
  const highlight = Math.exp(-((t - 0.32) ** 2) / 0.006);
  return { shade: 0.45 + 0.6 * curve, specular: highlight };
}

/** Square bar: flat face, slightly darker edges. */
function barShade(t: number): number {
  return t < 0.18 ? 1.12 : t > 0.82 ? 0.7 : 1;
}

function paintHorizontalRail(
  px: PixelBuffer,
  top: number,
  thickness: number,
  draw: (x: number, y: number, t: number) => void,
): void {
  for (let y = top; y < top + thickness; y++) {
    const t = (y - top + 0.5) / thickness;
    for (let x = 0; x < px.width; x++) draw(x, y, t);
  }
}

/** Mild-steel railing: square vertical bars every 4", top and bottom rail. */
export function generateMsRailing(color: Rgb): GeneratedTexture {
  const PX_PER_FT = 96;
  const W = PX_PER_FT; // 3 bars per foot
  const H = Math.round(RAILING_HEIGHT_FT * PX_PER_FT);
  const SPACING = 32;
  const BAR = 6;
  const TOP = 16;
  const BOTTOM = 12;
  const pixels = createPixels(W, H);

  for (let y = TOP; y < H - BOTTOM; y++) {
    for (let x = 0; x < W; x++) {
      const xIn = (x + BAR / 2) % SPACING;
      if (xIn >= BAR) continue;
      putPixel(pixels, x, y, color, barShade((xIn + 0.5) / BAR));
    }
  }
  const rail = (x: number, y: number, t: number) => putPixel(pixels, x, y, color, barShade(t));
  paintHorizontalRail(pixels, 0, TOP, rail);
  paintHorizontalRail(pixels, H - BOTTOM, BOTTOM, rail);
  return { pixels, realSizeFt: { w: W / PX_PER_FT, h: RAILING_HEIGHT_FT }, fit: "region-height" };
}

/** Brushed stainless steel: round balusters every 5", round handrail. */
export function generateSsRailing(color: Rgb, rng: Rng): GeneratedTexture {
  const PX_PER_FT = 96;
  const SPACING = 40;
  const W = SPACING * 3; // 1.25 ft
  const H = Math.round(RAILING_HEIGHT_FT * PX_PER_FT);
  const POST = 8;
  const RAIL = 16;
  const BOTTOM = 8;
  const pixels = createPixels(W, H);
  const vertical = tileableNoise(W, H, rng, { cellsX: 60, cellsY: 2, octaves: 2 });
  const horizontal = tileableNoise(W, H, rng, { cellsX: 2, cellsY: 84, octaves: 2 });

  const steel = (x: number, y: number, t: number, brushed: number) => {
    const { shade, specular } = tubeShade(t);
    const lit = mixColors(color, WHITE, Math.min(1, specular * 0.75));
    putPixel(pixels, x, y, lit, shade * (0.92 + 0.16 * brushed));
  };

  for (let y = RAIL; y < H - BOTTOM; y++) {
    for (let x = 0; x < W; x++) {
      const xIn = (x + POST / 2) % SPACING;
      if (xIn < POST) steel(x, y, (xIn + 0.5) / POST, vertical[y * W + x]);
    }
  }
  paintHorizontalRail(pixels, 0, RAIL, (x, y, t) => steel(x, y, t, horizontal[y * W + x]));
  paintHorizontalRail(pixels, H - BOTTOM, BOTTOM, (x, y, t) => steel(x, y, t, horizontal[y * W + x]));
  return { pixels, realSizeFt: { w: W / PX_PER_FT, h: RAILING_HEIGHT_FT }, fit: "region-height" };
}

/**
 * Frameless glass: 4 ft panels with a translucent tint, two soft diagonal
 * reflection bands, slightly denser edges, a steel cap rail and base shoe.
 */
export function generateGlassRailing(color: Rgb): GeneratedTexture {
  const PX_PER_FT = 48;
  const W = 4 * PX_PER_FT;
  const H = Math.round(RAILING_HEIGHT_FT * PX_PER_FT);
  const CAP = 8;
  const SHOE = 6;
  const pixels = createPixels(W, H);
  const steel: Rgb = { r: 196, g: 200, b: 204 };
  const edgeTint = mixColors(color, { r: 90, g: 140, b: 120 }, 0.5);

  for (let y = CAP; y < H - SHOE; y++) {
    for (let x = 0; x < W; x++) {
      if (x < 1) continue; // gap between panels
      // Reflection bands run diagonally (bottom-left to top-right).
      const d = (x / W + (y / H) * 0.7) % 1;
      const band = smoothstep(0.12, 0.2, d) * (1 - smoothstep(0.26, 0.36, d)) +
        0.6 * smoothstep(0.5, 0.54, d) * (1 - smoothstep(0.56, 0.6, d));
      const edge = x < 4 || x >= W - 3;
      const tint = edge ? edgeTint : mixColors(color, WHITE, band * 0.7);
      putPixel(pixels, x, y, tint, 1, edge ? 150 : 56 + 80 * band);
    }
  }
  const metal = (x: number, y: number, t: number) => {
    const { shade, specular } = tubeShade(t);
    putPixel(pixels, x, y, mixColors(steel, WHITE, specular * 0.7), shade);
  };
  paintHorizontalRail(pixels, 0, CAP, metal);
  paintHorizontalRail(pixels, H - SHOE, SHOE, (x, y) => putPixel(pixels, x, y, steel, 0.72));
  return { pixels, realSizeFt: { w: 4, h: RAILING_HEIGHT_FT }, fit: "region-height" };
}
