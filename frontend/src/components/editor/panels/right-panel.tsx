"use client";

import { motion } from "motion/react";
import { EstimateSummary } from "./estimate-summary";

/** Desktop right panel (360px), shown from the Design step on: the live estimate summary. */
export function RightPanel() {
  return (
    <motion.aside
      aria-label="Estimate summary"
      className="flex h-full w-90 shrink-0 flex-col border-l bg-card"
      initial={{ opacity: 0, x: 16 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ type: "spring", stiffness: 300, damping: 30 }}
    >
      <div className="min-h-0 flex-1 overflow-y-auto">
        <EstimateSummary />
      </div>
    </motion.aside>
  );
}
