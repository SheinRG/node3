"use client";

import { ArrowLeft, Keyboard, Redo2, Undo2 } from "lucide-react";
import Link from "next/link";
import { Wordmark } from "@/components/brand/wordmark";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useEditorIsMac } from "@/hooks/use-editor-media";
import { redo, undo, useHistoryAvailability } from "@/stores/editor-history";
import { useEditorStore } from "@/stores/editor-store";
import { IconButton } from "../icon-button";
import { ExportButton } from "./export-button";
import { ProjectName } from "./project-name";
import { SaveStatus } from "./save-status";

function BackLink() {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Link
          href="/dashboard"
          aria-label="Back to projects"
          className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 sm:hidden"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
        </Link>
      </TooltipTrigger>
      <TooltipContent side="bottom">Back to projects</TooltipContent>
    </Tooltip>
  );
}

/** Editor chrome: logo, project name, save status, history, shortcuts and export. */
export function EditorTopBar() {
  const { canUndo, canRedo } = useHistoryAvailability();
  const setShortcutsOpen = useEditorStore((s) => s.setShortcutsOpen);
  const isMac = useEditorIsMac();
  const mod = isMac ? "⌘" : "Ctrl+";

  return (
    <header className="flex h-14 shrink-0 items-center gap-2 border-b bg-card px-2 sm:gap-3 sm:px-4">
      <BackLink />
      <Wordmark href="/dashboard" className="hidden shrink-0 sm:inline-flex" />
      <span aria-hidden="true" className="hidden h-5 w-px bg-border sm:block" />
      <div className="flex min-w-0 flex-1 items-center gap-1 sm:gap-2">
        <ProjectName />
        <span className="hidden md:block">
          <SaveStatus />
        </span>
        <span className="md:hidden">
          <SaveStatus compact />
        </span>
      </div>
      <div className="flex shrink-0 items-center gap-0.5">
        <IconButton label="Undo" shortcut={`${mod}Z`} disabled={!canUndo} onClick={undo}>
          <Undo2 />
        </IconButton>
        <IconButton label="Redo" shortcut={`${mod}Shift+Z`} disabled={!canRedo} onClick={redo}>
          <Redo2 />
        </IconButton>
        <IconButton
          label="Keyboard shortcuts"
          shortcut="?"
          className="hidden md:inline-flex"
          onClick={() => setShortcutsOpen(true)}
        >
          <Keyboard />
        </IconButton>
      </div>
      <span className="hidden sm:block">
        <ExportButton />
      </span>
      <span className="sm:hidden">
        <ExportButton compact />
      </span>
    </header>
  );
}
