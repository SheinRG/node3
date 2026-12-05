"use client";

import { useEffect, useState } from "react";
import { useEditorStore } from "@/stores/editor-store";

export type EditorImageStatus = "idle" | "loading" | "ready" | "error";

const cache = new Map<string, Promise<HTMLImageElement>>();
const MAX_CACHED = 3;

/**
 * Loads a URL into a decoded, CORS-clean <img> (so pixels can be read back
 * into canvases). Shared by every layer that draws the photo.
 */
export function loadEditorImage(url: string): Promise<HTMLImageElement> {
  const hit = cache.get(url);
  if (hit) return hit;
  const promise = new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.decoding = "async";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("The photo could not be loaded."));
    img.src = url;
  });
  promise.catch(() => cache.delete(url));
  cache.set(url, promise);
  while (cache.size > MAX_CACHED) cache.delete(cache.keys().next().value as string);
  return promise;
}

/** The project photo as an HTMLImageElement, for Konva layers and compositing. */
export function useEditorImage(): { image: HTMLImageElement | null; status: EditorImageStatus } {
  const url = useEditorStore((s) => s.imageUrl);
  const [loaded, setLoaded] = useState<{ url: string; image: HTMLImageElement | null } | null>(null);

  useEffect(() => {
    if (!url) return;
    let cancelled = false;
    loadEditorImage(url).then(
      (image) => !cancelled && setLoaded({ url, image }),
      () => !cancelled && setLoaded({ url, image: null }),
    );
    return () => {
      cancelled = true;
    };
  }, [url]);

  if (!url) return { image: null, status: "idle" };
  if (loaded?.url !== url) return { image: null, status: "loading" };
  return loaded.image ? { image: loaded.image, status: "ready" } : { image: null, status: "error" };
}
