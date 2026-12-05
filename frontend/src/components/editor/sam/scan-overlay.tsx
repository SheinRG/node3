"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useSam } from "@/hooks/use-sam";
import { useEditorStore } from "@/stores/editor-store";

/** "Scanning" effect over the photo while smart select loads the model and encodes the facade. */
export function ScanOverlay() {
  const step = useEditorStore((s) => s.step);
  const sam = useSam({ autoStart: false });
  const reduce = useReducedMotion();
  const busy = step === 2 && (sam.status === "loading" || sam.status === "encoding");
  const pct = sam.progress === null ? null : Math.round(sam.progress * 100);
  const label = sam.status === "encoding" ? "Analyzing facade" : "Loading model";

  return (
    <AnimatePresence>
      {busy && (
        <motion.div
          className="pointer-events-none absolute inset-0 overflow-hidden"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
          aria-hidden="true"
        >
          {!reduce && (
            <motion.div
              className="absolute inset-x-0 h-24 bg-linear-to-b from-transparent via-primary/25 to-transparent"
              initial={{ y: "-20%" }}
              animate={{ y: "110vh" }}
              transition={{ duration: 2.2, ease: "easeInOut", repeat: Infinity }}
            >
              <div className="absolute inset-x-0 top-1/2 h-px bg-primary/80 shadow-[0_0_12px_2px_rgba(194,65,12,0.6)]" />
            </motion.div>
          )}
          <div className="absolute top-4 left-1/2 -translate-x-1/2 rounded-full border border-stage-line bg-stage-raised/90 px-4 py-1.5 text-xs font-medium text-stone-200 backdrop-blur">
            {label}
            {sam.status === "loading" && pct !== null ? ` · ${pct}%` : "…"}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
