"use client";

import { Check, CloudOff, LoaderCircle } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import type { ReactNode } from "react";
import type { SaveStatus as SaveStatusValue } from "@/lib/editor/autosave";
import { cn } from "@/lib/utils";
import { useEditorStore } from "@/stores/editor-store";

const META: Record<SaveStatusValue, { label: string; tone: string; icon: ReactNode }> = {
  saved: {
    label: "Saved",
    tone: "text-sage",
    icon: (
      <motion.span
        className="inline-flex"
        initial={{ scale: 0.4 }}
        animate={{ scale: 1 }}
        transition={{ type: "spring", stiffness: 500, damping: 22 }}
      >
        <Check className="size-3.5" strokeWidth={2.5} />
      </motion.span>
    ),
  },
  saving: {
    label: "Saving…",
    tone: "text-muted-foreground",
    icon: <LoaderCircle className="size-3.5 animate-spin" />,
  },
  unsaved: {
    label: "Unsaved changes",
    tone: "text-muted-foreground",
    icon: (
      <span className="relative flex size-3.5 items-center justify-center">
        <span className="absolute size-2 animate-ping rounded-full bg-primary/40" />
        <span className="size-1.5 rounded-full bg-primary" />
      </span>
    ),
  },
  offline: {
    label: "Offline, will retry",
    tone: "text-destructive",
    icon: <CloudOff className="size-3.5" />,
  },
};

/** Animated save indicator. `compact` hides the text (still announced to screen readers). */
export function SaveStatus({ compact = false }: { compact?: boolean }) {
  const status = useEditorStore((s) => s.saveStatus);
  const meta = META[status];

  return (
    <div role="status" aria-live="polite" className="flex h-8 min-w-0 items-center text-xs" title={meta.label}>
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={status}
          className={cn("flex items-center gap-1.5 whitespace-nowrap", meta.tone)}
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -4 }}
          transition={{ duration: 0.18, ease: "easeOut" }}
        >
          <span aria-hidden="true" className="inline-flex">
            {meta.icon}
          </span>
          <span className={cn(compact && "sr-only")}>{meta.label}</span>
        </motion.span>
      </AnimatePresence>
    </div>
  );
}
