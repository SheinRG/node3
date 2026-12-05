"use client";

import { Check } from "lucide-react";
import { motion } from "motion/react";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useStepAvailability } from "@/hooks/use-editor-steps";
import type { StepState } from "@/lib/editor/step-availability";
import { EDITOR_STEPS, STEP_META, type EditorStep } from "@/lib/editor/steps";
import { cn } from "@/lib/utils";
import { useEditorStore } from "@/stores/editor-store";

const SPRING = { type: "spring", stiffness: 300, damping: 30 } as const;

function StepButton({
  step,
  state,
  active,
  onSelect,
}: {
  step: EditorStep;
  state: StepState;
  active: boolean;
  onSelect: (step: EditorStep) => void;
}) {
  const locked = !state.available;
  const done = state.complete && !active;
  const button = (
    <button
      type="button"
      aria-current={active ? "step" : undefined}
      aria-disabled={locked || undefined}
      aria-label={`Step ${step}: ${STEP_META[step].label}${locked ? " (locked)" : done ? " (done)" : ""}`}
      onClick={locked ? undefined : () => onSelect(step)}
      className={cn(
        "relative z-10 flex h-8 items-center gap-2 rounded-full px-2 text-sm outline-none transition-colors focus-visible:ring-3 focus-visible:ring-ring/50 sm:px-3",
        active ? "text-foreground" : "text-muted-foreground",
        locked ? "cursor-not-allowed opacity-55" : !active && "hover:text-foreground",
      )}
    >
      {active && (
        <motion.span
          layoutId="step-rail-active"
          className="absolute inset-0 -z-10 rounded-full border bg-card shadow-soft"
          transition={SPRING}
        />
      )}
      <span
        aria-hidden="true"
        className={cn(
          "tabular flex size-5 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold transition-colors",
          active && "bg-primary text-primary-foreground",
          done && "bg-sage text-white",
          !active && !done && "border border-current",
        )}
      >
        {done ? <Check className="size-3" strokeWidth={3} /> : step}
      </span>
      <span className={cn("font-medium", !active && "hidden md:inline")}>{STEP_META[step].label}</span>
    </button>
  );

  if (!locked) return button;
  return (
    <Tooltip>
      <TooltipTrigger asChild>{button}</TooltipTrigger>
      <TooltipContent side="bottom">{state.reason}</TooltipContent>
    </Tooltip>
  );
}

/** Workflow rail: Upload → Regions → Scale → Design → Estimate, with an animated progress fill. */
export function StepRail() {
  const current = useEditorStore((s) => s.step);
  const setStep = useEditorStore((s) => s.setStep);
  const availability = useStepAvailability();
  const progress = (current - 1) / (EDITOR_STEPS.length - 1);

  return (
    <nav aria-label="Editor steps" className="relative shrink-0 border-b bg-background px-2 py-2 sm:px-4">
      <div className="relative mx-auto max-w-3xl">
        <div aria-hidden="true" className="absolute inset-x-6 top-1/2 h-px -translate-y-1/2 bg-border">
          <motion.div
            className="h-full origin-left bg-primary/70"
            initial={false}
            animate={{ scaleX: progress }}
            transition={SPRING}
          />
        </div>
        <ol className="relative flex items-center justify-between gap-1">
          {EDITOR_STEPS.map((step) => (
            <li key={step} className="bg-background">
              <StepButton
                step={step}
                state={availability[step]}
                active={step === current}
                onSelect={setStep}
              />
            </li>
          ))}
        </ol>
      </div>
    </nav>
  );
}
