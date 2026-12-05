"use client";

import { Pencil } from "lucide-react";
import { useState, type KeyboardEvent } from "react";
import { toast } from "sonner";
import { PROJECT_NAME_MAX, projectNameSchema } from "@/lib/projects/defaults";
import { useEditorStore } from "@/stores/editor-store";

/** Inline-editable project name: click to edit, Enter/blur saves, Esc cancels. */
export function ProjectName() {
  const name = useEditorStore((s) => s.name);
  const setName = useEditorStore((s) => s.setName);
  const [draft, setDraft] = useState<string | null>(null);

  const commit = () => {
    if (draft === null) return;
    const parsed = projectNameSchema.safeParse(draft);
    if (parsed.success) setName(parsed.data);
    else if (draft.trim() !== "") toast.error(parsed.error.issues[0]?.message ?? "Enter a valid name.");
    setDraft(null);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter") {
      event.preventDefault();
      commit();
    } else if (event.key === "Escape") {
      event.preventDefault();
      setDraft(null);
    }
  };

  if (draft !== null) {
    return (
      <input
        autoFocus
        value={draft}
        maxLength={PROJECT_NAME_MAX}
        aria-label="Project name"
        onChange={(event) => setDraft(event.target.value)}
        onBlur={commit}
        onKeyDown={onKeyDown}
        onFocus={(event) => event.currentTarget.select()}
        className="h-8 w-full max-w-72 min-w-0 rounded-lg border border-input bg-card px-2 text-sm font-medium outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
      />
    );
  }

  return (
    <button
      type="button"
      onClick={() => setDraft(name)}
      aria-label={`Rename project: ${name}`}
      title="Rename project"
      className="group flex h-8 max-w-72 min-w-0 items-center gap-1.5 rounded-lg px-2 text-sm font-medium outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      <span className="truncate">{name}</span>
      <Pencil
        aria-hidden="true"
        className="size-3.5 shrink-0 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100"
      />
    </button>
  );
}
