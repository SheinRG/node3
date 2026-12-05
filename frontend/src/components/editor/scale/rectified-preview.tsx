"use client";

import { useEffect, useRef } from "react";
import { useCalibration } from "@/hooks/use-calibration";
import { applyHomography, invertMat3 } from "@/lib/estimation";
import { useEditorStore } from "@/stores/editor-store";

const OUT_WIDTH = 272;

/** Small "straightened facade" thumbnail: samples the photo through H⁻¹. */
export function RectifiedPreview() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const calibration = useCalibration();
  const imageUrl = useEditorStore((s) => s.imageUrl);
  const image = useEditorStore((s) => s.image);
  const applied = calibration?.perspectiveApplied ?? false;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !calibration || !imageUrl || !image || !applied) return;
    let cancelled = false;
    const photo = new Image();
    photo.crossOrigin = "anonymous";
    photo.onload = () => {
      if (cancelled) return;
      const s = Math.min(1, 900 / Math.max(image.width, image.height));
      const src = document.createElement("canvas");
      src.width = Math.round(image.width * s);
      src.height = Math.round(image.height * s);
      const sctx = src.getContext("2d");
      const ctx = canvas.getContext("2d");
      if (!sctx || !ctx) return;
      sctx.drawImage(photo, 0, 0, src.width, src.height);
      const pixels = sctx.getImageData(0, 0, src.width, src.height).data;
      const { rectWidth, rectHeight, H } = calibration;
      const outW = OUT_WIDTH;
      const outH = Math.max(1, Math.min(360, Math.round((OUT_WIDTH * rectHeight) / rectWidth)));
      canvas.width = outW;
      canvas.height = outH;
      const out = ctx.createImageData(outW, outH);
      const Hinv = invertMat3(H);
      for (let y = 0; y < outH; y++) {
        for (let x = 0; x < outW; x++) {
          const p = applyHomography(Hinv, { x: ((x + 0.5) / outW) * rectWidth, y: ((y + 0.5) / outH) * rectHeight });
          const sx = Math.floor(p.x * s);
          const sy = Math.floor(p.y * s);
          const o = (y * outW + x) * 4;
          if (sx < 0 || sy < 0 || sx >= src.width || sy >= src.height) {
            out.data[o + 3] = 0;
            continue;
          }
          const i = (sy * src.width + sx) * 4;
          out.data[o] = pixels[i];
          out.data[o + 1] = pixels[i + 1];
          out.data[o + 2] = pixels[i + 2];
          out.data[o + 3] = 255;
        }
      }
      ctx.putImageData(out, 0, 0);
    };
    photo.src = imageUrl;
    return () => {
      cancelled = true;
    };
  }, [calibration, imageUrl, image, applied]);

  if (!applied) return null;
  return (
    <figure className="overflow-hidden rounded-xl border bg-stage p-2">
      <canvas ref={canvasRef} className="mx-auto block h-auto max-w-full rounded-md" aria-label="Straightened facade preview" role="img" />
      <figcaption className="mt-2 text-center text-[11px] text-stone-400">Straightened facade preview</figcaption>
    </figure>
  );
}
