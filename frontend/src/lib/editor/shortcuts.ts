import type { EditorTool } from "./tools";

export type ShortcutAction =
  | { type: "undo" }
  | { type: "redo" }
  | { type: "tool"; tool: EditorTool }
  | { type: "zoom-in" }
  | { type: "zoom-out" }
  | { type: "fit" }
  | { type: "delete" }
  | { type: "escape" }
  | { type: "help" };

export interface KeyLike {
  key: string;
  code: string;
  ctrlKey: boolean;
  metaKey: boolean;
  shiftKey: boolean;
  altKey: boolean;
}

const TOOL_KEYS: Record<string, EditorTool> = {
  KeyV: "select",
  KeyP: "polygon",
  KeyS: "sam",
  KeyB: "brush",
  KeyE: "eraser",
};

/**
 * Maps a keydown to an editor action. Uses `code` for letters so shortcuts
 * work on non-Latin keyboard layouts. Browser zoom (Ctrl +/-/0) is left alone.
 */
export function resolveShortcut(e: KeyLike): ShortcutAction | null {
  const mod = e.ctrlKey || e.metaKey;
  if (mod && !e.altKey) {
    if (e.code === "KeyZ") return e.shiftKey ? { type: "redo" } : { type: "undo" };
    if (e.code === "KeyY" && !e.shiftKey) return { type: "redo" };
    return null;
  }
  if (e.altKey || mod) return null;

  if (e.key === "?") return { type: "help" };
  if (e.key === "Escape") return { type: "escape" };
  if (e.key === "Delete" || e.key === "Backspace") return { type: "delete" };
  if (e.key === "+" || e.key === "=" || e.code === "NumpadAdd") return { type: "zoom-in" };
  if (e.key === "-" || e.key === "_" || e.code === "NumpadSubtract") return { type: "zoom-out" };
  if (e.key === "0" || e.code === "Numpad0") return { type: "fit" };
  if (!e.shiftKey && e.code in TOOL_KEYS) return { type: "tool", tool: TOOL_KEYS[e.code] };
  return null;
}

/** True when keys should go to a text field instead of the editor. */
export function isTypingTarget(target: EventTarget | null): boolean {
  if (typeof HTMLElement === "undefined" || !(target instanceof HTMLElement)) return false;
  if (target.isContentEditable) return true;
  const tag = target.tagName;
  if (tag === "TEXTAREA" || tag === "SELECT") return true;
  if (tag !== "INPUT") return false;
  const type = (target as HTMLInputElement).type;
  return !["checkbox", "radio", "button", "submit", "reset", "range", "color", "file"].includes(type);
}

export interface ShortcutRow {
  keys: string[];
  label: string;
}

export interface ShortcutGroup {
  title: string;
  rows: ShortcutRow[];
}

export function shortcutGroups(isMac: boolean): ShortcutGroup[] {
  const mod = isMac ? "⌘" : "Ctrl";
  return [
    {
      title: "History",
      rows: [
        { keys: [mod, "Z"], label: "Undo" },
        { keys: [mod, "Shift", "Z"], label: "Redo" },
        ...(isMac ? [] : [{ keys: ["Ctrl", "Y"], label: "Redo" }]),
      ],
    },
    {
      title: "Tools (Regions step)",
      rows: [
        { keys: ["V"], label: "Select" },
        { keys: ["P"], label: "Polygon" },
        { keys: ["S"], label: "Smart select" },
        { keys: ["B"], label: "Brush" },
        { keys: ["E"], label: "Eraser" },
        { keys: ["Esc"], label: "Cancel the current tool" },
        { keys: ["Delete"], label: "Remove the selected regions" },
      ],
    },
    {
      title: "View",
      rows: [
        { keys: ["Space"], label: "Hold and drag to pan" },
        { keys: ["+"], label: "Zoom in" },
        { keys: ["-"], label: "Zoom out" },
        { keys: ["0"], label: "Fit to screen" },
        { keys: ["Wheel"], label: "Zoom at the cursor" },
      ],
    },
    { title: "Help", rows: [{ keys: ["?"], label: "Show this list" }] },
  ];
}
