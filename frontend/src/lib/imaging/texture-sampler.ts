import type { PixelBuffer } from "@/types/geometry";

/**
 * Mip chain: level 0 is the texture, each next level is a 2x2 box-filtered
 * half. Halving keeps tileability exactly, and sampling a coarser level when
 * the texture is minified avoids moiré on mortar lines and seams.
 * Stops when a side becomes odd or would drop below `minSide`.
 */
export function buildMipChain(base: PixelBuffer, minSide = 4): PixelBuffer[] {
  const levels = [base];
  let current = base;
  while (
    current.width % 2 === 0 &&
    current.height % 2 === 0 &&
    Math.min(current.width, current.height) / 2 >= minSide
  ) {
    current = halve(current);
    levels.push(current);
  }
  return levels;
}

/** Alpha-weighted 2x2 average so transparent texels do not darken edges. */
function halve(src: PixelBuffer): PixelBuffer {
  const w = src.width / 2;
  const h = src.height / 2;
  const out = new Uint8ClampedArray(w * h * 4);
  const s = src.data;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i00 = (2 * y * src.width + 2 * x) * 4;
      const i10 = i00 + 4;
      const i01 = i00 + src.width * 4;
      const i11 = i01 + 4;
      const a = s[i00 + 3] + s[i10 + 3] + s[i01 + 3] + s[i11 + 3];
      const o = (y * w + x) * 4;
      out[o + 3] = a / 4;
      if (a === 0) continue;
      for (let c = 0; c < 3; c++) {
        out[o + c] =
          (s[i00 + c] * s[i00 + 3] + s[i10 + c] * s[i10 + 3] + s[i01 + c] * s[i01 + 3] + s[i11 + c] * s[i11 + 3]) / a;
      }
    }
  }
  return { width: w, height: h, data: out };
}

/** Picks the level whose texel density is closest to (not below) one texel per pixel. */
export function chooseMipLevel(levelCount: number, texelsPerPixel: number): number {
  if (!(texelsPerPixel > 1)) return 0;
  return Math.min(levelCount - 1, Math.floor(Math.log2(texelsPerPixel)));
}

/**
 * Bilinear sample at normalized coordinates (1.0 = one tile). Wraps
 * horizontally; vertically wraps or clamps. Interpolates premultiplied alpha
 * so transparent gaps (railings) do not bleed dark fringes. Writes straight
 * RGBA (0..255) into `out`, which avoids allocating per pixel.
 */
export function sampleTexture(
  tex: PixelBuffer,
  u: number,
  v: number,
  wrapY: boolean,
  out: Float32Array,
): void {
  const w = tex.width;
  const h = tex.height;
  const data = tex.data;
  const fx = u * w - 0.5;
  const fy = v * h - 0.5;
  // Integer texel indices (int32 math is much faster than float modulo).
  const fx0 = Math.floor(fx) | 0;
  const fy0 = Math.floor(fy) | 0;
  const ax = fx - fx0;
  const ay = fy - fy0;

  let x0 = fx0 % w;
  if (x0 < 0) x0 += w;
  const x1 = x0 + 1 === w ? 0 : x0 + 1;
  let y0: number;
  let y1: number;
  if (wrapY) {
    y0 = fy0 % h;
    if (y0 < 0) y0 += h;
    y1 = y0 + 1 === h ? 0 : y0 + 1;
  } else {
    y0 = fy0 < 0 ? 0 : fy0 >= h ? h - 1 : fy0;
    y1 = fy0 + 1 < 0 ? 0 : fy0 + 1 >= h ? h - 1 : fy0 + 1;
  }

  const i00 = (y0 * w + x0) << 2;
  const i10 = (y0 * w + x1) << 2;
  const i01 = (y1 * w + x0) << 2;
  const i11 = (y1 * w + x1) << 2;
  let w00 = (1 - ax) * (1 - ay);
  let w10 = ax * (1 - ay);
  let w01 = (1 - ax) * ay;
  let w11 = ax * ay;

  const a00 = data[i00 + 3];
  const a10 = data[i10 + 3];
  const a01 = data[i01 + 3];
  const a11 = data[i11 + 3];
  let norm = 1;
  if ((a00 & a10 & a01 & a11) !== 255) {
    // Some texels are translucent: weight colours by alpha.
    w00 *= a00;
    w10 *= a10;
    w01 *= a01;
    w11 *= a11;
    const alpha = w00 + w10 + w01 + w11;
    out[3] = alpha;
    if (alpha <= 0) {
      out[0] = out[1] = out[2] = 0;
      return;
    }
    norm = 1 / alpha;
  } else {
    out[3] = 255;
  }
  out[0] = (data[i00] * w00 + data[i10] * w10 + data[i01] * w01 + data[i11] * w11) * norm;
  out[1] = (data[i00 + 1] * w00 + data[i10 + 1] * w10 + data[i01 + 1] * w01 + data[i11 + 1] * w11) * norm;
  out[2] = (data[i00 + 2] * w00 + data[i10 + 2] * w10 + data[i01 + 2] * w01 + data[i11 + 2] * w11) * norm;
}
