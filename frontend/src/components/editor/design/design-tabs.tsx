"use client";

import { Copy, MoreHorizontal, Pencil, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import { useEditorStore } from "@/stores/editor-store";

/** Named design variants ("Modern Grey", "Warm Stone"): switch, add, duplicate, rename, delete. */
export function DesignTabs() {
  const designs = useEditorStore((s) => s.designs);
  const activeId = useEditorStore((s) => s.activeDesignId);
  const [renaming, setRenaming] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);
  const store = useEditorStore.getState;
  const active = designs.find((d) => d.id === activeId);

  const rename = (id: string, value: string) => {
    setRenaming(null);
    const name = value.trim();
    if (name) store().renameDesign(id, name.slice(0, 40));
  };

  return (
    <div className="flex items-center gap-1.5">
      <div role="tablist" aria-label="Designs" className="flex min-w-0 flex-1 gap-1 overflow-x-auto rounded-xl border bg-background p-1">
        {designs.map((d) =>
          renaming === d.id ? (
            <input
              key={d.id}
              autoFocus
              defaultValue={d.name}
              aria-label="Design name"
              className="h-7 w-28 rounded-md border bg-card px-2 text-xs outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
              onBlur={(e) => rename(d.id, e.currentTarget.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") rename(d.id, e.currentTarget.value);
                if (e.key === "Escape") setRenaming(null);
              }}
            />
          ) : (
            <button
              key={d.id}
              type="button"
              role="tab"
              aria-selected={d.id === activeId}
              onClick={() => store().setActiveDesign(d.id)}
              onDoubleClick={() => setRenaming(d.id)}
              className={cn(
                "h-7 shrink-0 rounded-md px-2.5 text-xs font-medium whitespace-nowrap outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                d.id === activeId ? "bg-card shadow-soft" : "text-muted-foreground hover:text-foreground",
              )}
            >
              {d.name}
            </button>
          ),
        )}
      </div>
      <button
        type="button"
        aria-label="New design"
        title="New design"
        className="rounded-lg border bg-card p-1.5 outline-none hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50"
        onClick={() => store().addDesign(`Design ${designs.length + 1}`)}
      >
        <Plus className="size-4" aria-hidden="true" />
      </button>
      <DropdownMenu>
        <DropdownMenuTrigger aria-label="Design actions" className="rounded-lg border bg-card p-1.5 outline-none hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50">
          <MoreHorizontal className="size-4" aria-hidden="true" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onSelect={() => setRenaming(activeId)}>
            <Pencil aria-hidden="true" /> Rename
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => store().duplicateDesign(activeId)}>
            <Copy aria-hidden="true" /> Duplicate
          </DropdownMenuItem>
          <DropdownMenuItem variant="destructive" disabled={designs.length <= 1} onSelect={() => setDeleting(activeId)}>
            <Trash2 aria-hidden="true" /> Delete
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <AlertDialog open={deleting !== null} onOpenChange={(open) => !open && setDeleting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete “{active?.name}”?</AlertDialogTitle>
            <AlertDialogDescription>Its material choices are removed. Your regions and other designs stay.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (deleting) store().deleteDesign(deleting);
                setDeleting(null);
              }}
            >
              Delete design
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
