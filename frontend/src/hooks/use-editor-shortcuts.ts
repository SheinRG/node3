"use client";

import { useEffect } from "react";
import { isTypingTarget, resolveShortcut, type ShortcutAction } from "@/lib/editor/shortcuts";
import { ZOOM_STEP } from "@/lib/editor/view";
import { redo, undo } from "@/stores/editor-history";
import { useEditorStore } from "@/stores/editor-store";

const OVERLAY_SELECTOR = '[role="dialog"],[role="alertdialog"],[role="menu"],[role="listbox"]';
const INTERACTIVE_SELECTOR = 'button,a[href],input,select,textarea,summary,[role="button"],[role="tab"],[role="switch"],[role="slider"]';

function insideOverlay(target: EventTarget | null): boolean {
  return target instanceof Element && target.closest(OVERLAY_SELECTOR) !== null;
}

/** Space pans only when it wouldn't press a focused control. */
function spaceCanPan(target: EventTarget | null): boolean {
  return !(target instanceof Element && target.closest(INTERACTIVE_SELECTOR));
}

function perform(action: ShortcutAction): boolean {
  const store = useEditorStore.getState();
  const onCanvas = store.step >= 2 && store.image !== null;
  switch (action.type) {
    case "undo":
      undo();
      return true;
    case "redo":
      redo();
      return true;
    case "help":
      store.setShortcutsOpen(true);
      return true;
    case "tool":
      // Region tools only exist on the Regions step; V works on any canvas step.
      if (!onCanvas || (action.tool !== "select" && store.step !== 2)) return false;
      store.setTool(action.tool);
      return true;
    case "zoom-in":
    case "zoom-out":
      if (!onCanvas) return false;
      store.zoomBy(action.type === "zoom-in" ? ZOOM_STEP : 1 / ZOOM_STEP);
      return true;
    case "fit":
      if (!onCanvas) return false;
      store.fitToScreen();
      return true;
    case "delete":
      if (store.step !== 2 || store.selectedRegionIds.length === 0) return false;
      store.requestRemoveRegions(store.selectedRegionIds);
      return true;
    case "escape":
      if (store.tool !== "select") store.setTool("select");
      else if (store.selectedRegionIds.length > 0) store.selectRegion(null);
      else return false;
      return true;
  }
}

/** Global editor keyboard shortcuts; ignored while typing or inside dialogs. */
export function useEditorShortcuts(): void {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.isComposing) return;
      if (isTypingTarget(event.target) || insideOverlay(event.target)) return;

      if (event.code === "Space" && !event.ctrlKey && !event.metaKey && !event.altKey) {
        if (!spaceCanPan(event.target)) return;
        event.preventDefault();
        if (!event.repeat) useEditorStore.getState().setSpacePanning(true);
        return;
      }

      const action = resolveShortcut(event);
      if (action && perform(action)) event.preventDefault();
    };
    const onKeyUp = (event: KeyboardEvent) => {
      if (event.code === "Space") useEditorStore.getState().setSpacePanning(false);
    };
    const stopPanning = () => useEditorStore.getState().setSpacePanning(false);

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", stopPanning);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", stopPanning);
      stopPanning();
    };
  }, []);
}
