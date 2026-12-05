"use client";

import { useSyncExternalStore } from "react";

const DESKTOP_QUERY = "(min-width: 1024px)";

function subscribe(onChange: () => void): () => void {
  const query = window.matchMedia(DESKTOP_QUERY);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

/** Desktop editor layout (side panels) at >= 1024px; bottom sheets below. */
export function useEditorIsDesktop(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(DESKTOP_QUERY).matches,
    () => true,
  );
}

const MAC_PATTERN = /Mac|iPhone|iPad|iPod/i;

/** ⌘ vs Ctrl in shortcut hints. */
export function useEditorIsMac(): boolean {
  return useSyncExternalStore(
    () => () => {},
    () => MAC_PATTERN.test(navigator.userAgent),
    () => false,
  );
}
