"use client";

import { AnimatePresence, motion } from "motion/react";
import { STEP_META, type EditorStep } from "@/lib/editor/steps";
import { useEditorStore } from "@/stores/editor-store";
import { UploadTips } from "../upload/upload-tips";
import { DesignPanel } from "./design-panel";
import { EstimatePanel } from "./estimate-panel";
import { RegionsPanel } from "./regions-panel";
import { ScalePanel } from "./scale-panel";

/** Contextual panel body for a step (shared by the desktop panel and the mobile sheet). */
export function StepPanelBody({ step }: { step: EditorStep }) {
  switch (step) {
    case 1:
      return <UploadTips />;
    case 2:
      return <RegionsPanel />;
    case 3:
      return <ScalePanel />;
    case 4:
      return <DesignPanel />;
    case 5:
      return <EstimatePanel />;
  }
}

/** Desktop left panel (320px): step header + contextual tools, crossfading between steps. */
export function LeftPanel() {
  const step = useEditorStore((s) => s.step);
  const meta = STEP_META[step];

  return (
    <aside aria-label={`${meta.label} tools`} className={`flex h-full shrink-0 flex-col border-r bg-card ${step === 5 ? "w-[30rem]" : "w-80"}`}>
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={step}
          className="flex min-h-0 flex-1 flex-col"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -4 }}
          transition={{ duration: 0.2, ease: "easeOut" }}
        >
          <header className="border-b px-5 pt-4 pb-3">
            <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
              Step {step} of 5
            </p>
            <h2 className="mt-0.5 font-display text-2xl leading-tight">{meta.label}</h2>
            <p className="mt-1 text-sm text-muted-foreground">{meta.hint}</p>
          </header>
          <div className="min-h-0 flex-1 overflow-y-auto">
            <StepPanelBody step={step} />
          </div>
        </motion.div>
      </AnimatePresence>
    </aside>
  );
}
