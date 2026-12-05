import type { PixelBuffer } from "@/types/geometry";

/** Decoded RGBA pixels of the project photo, cached per URL (one photo at a time). */
let cached: { url: string; promise: Promise<PixelBuffer> } | null = null;

export function loadPixels(url: string): Promise<PixelBuffer> {
  if (cached?.url === url) return cached.promise;
  const promise = new Promise<PixelBuffer>((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
      const ctx = canvas.getContext("2d", { willReadFrequently: true });
      if (!ctx) return reject(new Error("Canvas is not available."));
      ctx.drawImage(img, 0, 0);
      const data = ctx.getImageData(0, 0, canvas.width, canvas.height);
      resolve({ width: data.width, height: data.height, data: data.data });
    };
    img.onerror = () => reject(new Error("Couldn't load the photo."));
    img.src = url;
  });
  cached = { url, promise };
  promise.catch(() => {
    if (cached?.promise === promise) cached = null;
  });
  return promise;
}
