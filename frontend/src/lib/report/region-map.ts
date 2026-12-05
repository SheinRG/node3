import { get2dContext } from "@/lib/imaging/canvas-utils";
import { traceContours } from "@/lib/imaging/contours";
import { parseHexColor } from "@/lib/imaging/procedural";
import type { BinaryMask } from "@/types/geometry";
import { createCanvas, reportScale } from "./image-io";
import { maskLabelPoint } from "./label-point";
import type { ReportRegionRef } from "./types";

export interface MapRegion {
  ref: ReportRegionRef;
  mask: BinaryMask;
}

const FILL_ALPHA = 0.3;
const DIM = "rgba(20, 20, 19, 0.38)";
const INK = "#1A1A17";

/** Translucent region fills at photo resolution, as one canvas. */
function fillCanvas(regions: readonly MapRegion[], width: number, height: number): HTMLCanvasElement {
  const canvas = createCanvas(width, height);
  const ctx = get2dContext(canvas);
  const image = ctx.createImageData(width, height);
  const out = image.data;
  const alpha = Math.round(FILL_ALPHA * 255);
  for (const { ref, mask } of regions) {
    const { r, g, b } = parseHexColor(ref.color);
    for (let i = 0; i < mask.data.length; i++) {
      if (mask.data[i] === 0) continue;
      const p = i * 4;
      out[p] = r;
      out[p + 1] = g;
      out[p + 2] = b;
      out[p + 3] = alpha;
    }
  }
  ctx.putImageData(image, 0, 0);
  return canvas;
}

function strokeOutlines(ctx: CanvasRenderingContext2D, regions: readonly MapRegion[], scale: number, unit: number) {
  ctx.lineJoin = "round";
  ctx.lineWidth = 2 * unit;
  for (const { ref, mask } of regions) {
    ctx.strokeStyle = ref.color;
    ctx.beginPath();
    for (const contour of traceContours(mask, 1)) {
      contour.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x * scale, p.y * scale) : ctx.lineTo(p.x * scale, p.y * scale)));
      ctx.closePath();
    }
    ctx.stroke();
  }
}

function drawLabels(ctx: CanvasRenderingContext2D, regions: readonly MapRegion[], scale: number, unit: number) {
  const radius = 11 * unit;
  ctx.font = `700 ${Math.round(11 * unit)}px Helvetica, Arial, sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  for (const { ref, mask } of regions) {
    const point = maskLabelPoint(mask);
    if (!point) continue;
    const x = point.x * scale;
    const y = point.y * scale;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fillStyle = ref.color;
    ctx.fill();
    ctx.lineWidth = 1.5 * unit;
    ctx.strokeStyle = "rgba(255, 255, 255, 0.9)";
    ctx.stroke();
    ctx.fillStyle = INK;
    ctx.fillText(String(ref.number), x, y + 0.5 * unit);
  }
}

/**
 * Region map for the report: the photo slightly dimmed, translucent region
 * fills, coloured outlines and numbered labels that match the legend.
 * Drawn up to 2x (long side capped) so lines and numbers stay crisp.
 */
export function drawRegionMap(photo: HTMLCanvasElement, regions: readonly MapRegion[]): HTMLCanvasElement {
  const { width, height } = photo;
  const scale = reportScale(width, height, 2);
  const canvas = createCanvas(width * scale, height * scale);
  const ctx = get2dContext(canvas);
  const unit = Math.max(canvas.width, canvas.height) / 1000;

  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(photo, 0, 0, canvas.width, canvas.height);
  ctx.fillStyle = DIM;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(fillCanvas(regions, width, height), 0, 0, canvas.width, canvas.height);
  strokeOutlines(ctx, regions, scale, unit);
  drawLabels(ctx, regions, scale, unit);
  return canvas;
}
