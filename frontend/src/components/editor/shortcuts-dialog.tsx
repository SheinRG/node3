"use client";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useEditorIsMac } from "@/hooks/use-editor-media";
import { shortcutGroups } from "@/lib/editor/shortcuts";
import { useEditorStore } from "@/stores/editor-store";

function Keys({ keys }: { keys: string[] }) {
  return (
    <span className="flex shrink-0 items-center gap-1">
      {keys.map((key) => (
        <kbd
          key={key}
          className="inline-flex h-6 min-w-6 items-center justify-center rounded-md border bg-background px-1.5 font-sans text-xs font-medium shadow-[0_1px_0_var(--line)]"
        >
          {key}
        </kbd>
      ))}
    </span>
  );
}

/** "?" dialog listing every editor shortcut. */
export function ShortcutsDialog() {
  const open = useEditorStore((s) => s.shortcutsOpen);
  const setOpen = useEditorStore((s) => s.setShortcutsOpen);
  const groups = shortcutGroups(useEditorIsMac());

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="max-h-[85dvh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl font-normal">Keyboard shortcuts</DialogTitle>
          <DialogDescription>Work faster on the canvas. Shortcuts pause while you type.</DialogDescription>
        </DialogHeader>
        <div className="grid gap-5 sm:grid-cols-2">
          {groups.map((group) => (
            <section key={group.title}>
              <h3 className="mb-2 text-xs font-medium tracking-wide text-muted-foreground uppercase">
                {group.title}
              </h3>
              <ul className="grid gap-2">
                {group.rows.map((row) => (
                  <li key={`${row.label}-${row.keys.join("+")}`} className="flex items-center justify-between gap-3 text-sm">
                    <span>{row.label}</span>
                    <Keys keys={row.keys} />
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}
