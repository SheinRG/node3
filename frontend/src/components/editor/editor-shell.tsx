"use client";

import { AnimatePresence } from "motion/react";
import { useEditorAutosave } from "@/hooks/use-editor-autosave";
import { useEditorIsDesktop } from "@/hooks/use-editor-media";
import type { SampleId } from "@/lib/editor/samples";
import { useEditorShortcuts } from "@/hooks/use-editor-shortcuts";
import { useEditorStore } from "@/stores/editor-store";
import { EditorStage } from "./canvas/editor-stage";
import { EditorSaveNowProvider } from "./editor-save-context";
import { LeftPanel } from "./panels/left-panel";
import { MobilePanels } from "./panels/mobile-panels";
import { RightPanel } from "./panels/right-panel";
import { RemoveRegionsDialog } from "./remove-regions-dialog";
import { ShortcutsDialog } from "./shortcuts-dialog";
import { StepRail } from "./step-rail";
import { EditorTopBar } from "./top-bar/editor-top-bar";
import { UploadStep } from "./upload/upload-step";

/**
 * Editor layout. Desktop (>= 1024px): top bar, step rail, 320px left panel,
 * dark stage, 360px right panel from step 4. Smaller: full-width stage with
 * the panels in a bottom sheet.
 */
export function EditorShell({ sample }: { sample: SampleId | null }) {
  const saveNow = useEditorAutosave();
  useEditorShortcuts();
  const isDesktop = useEditorIsDesktop();
  const step = useEditorStore((s) => s.step);
  const showRight = isDesktop && step >= 4;

  return (
    <EditorSaveNowProvider value={saveNow}>
      <div className="flex h-dvh flex-col overflow-hidden bg-background">
        <EditorTopBar />
        <StepRail />
        <div className="flex min-h-0 flex-1">
          {isDesktop && <LeftPanel />}
          <main aria-label="Editor canvas" className="relative min-w-0 flex-1 bg-stage">
            {step === 1 ? <UploadStep sample={sample} /> : <EditorStage />}
          </main>
          <AnimatePresence initial={false}>{showRight && <RightPanel key="right" />}</AnimatePresence>
        </div>
        {!isDesktop && <MobilePanels />}
      </div>
      <ShortcutsDialog />
      <RemoveRegionsDialog />
    </EditorSaveNowProvider>
  );
}
