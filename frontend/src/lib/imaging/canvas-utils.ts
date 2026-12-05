import type { PixelBuffer } from "@/types/geometry";

/**
 * Browser-only helpers to move PixelBuffers in and out of canvases.
 * (Worker results, layers and swatches are plain PixelBuffers.)
 */

/** Wraps the buffer's memory as ImageData without copying when possible. */
export function toImageData(buffer: PixelBuffer): ImageData {
  const { data } = buffer;
  // ImageData needs a plain ArrayBuffer; copy only if it is shared memory.
  const view =
    data.buffer instanceof ArrayBuffer
      ? new Uint8ClampedArray(data.buffer, data.byteOffset, data.length)
      : new Uint8ClampedArray(data);
  return new ImageData(view, buffer.width, buffer.height);
}

export function get2dContext(canvas: HTMLCanvasElement): CanvasRenderingContext2D {
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D is not available in this browser.");
  return ctx;
}

/** Paints a PixelBuffer into `canvas` (resized to fit) or a new canvas. */
export function pixelBufferToCanvas(
  buffer: PixelBuffer,
  canvas: HTMLCanvasElement = document.createElement("canvas"),
): HTMLCanvasElement {
  canvas.width = buffer.width;
  canvas.height = buffer.height;
  get2dContext(canvas).putImageData(toImageData(buffer), 0, 0);
  return canvas;
}

export function canvasToBlob(canvas: HTMLCanvasElement, type: string, quality?: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("Could not encode the image."))),
      type,
      quality,
    );
  });
}
