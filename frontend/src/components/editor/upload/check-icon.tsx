"use client";

import { motion } from "motion/react";
import type { QualityStatus } from "@/lib/imaging/quality";
import { cn } from "@/lib/utils";

const PATHS: Record<QualityStatus, string[]> = {
  pass: ["M6 10.5l2.75 2.75L14 8"],
  warn: ["M10 6.25v4.5", "M10 13.6v.15"],
  reject: ["M7.25 7.25l5.5 5.5", "M12.75 7.25l-5.5 5.5"],
};

const TONE: Record<QualityStatus, string> = {
  pass: "bg-sage text-white",
  warn: "bg-amber-400 text-stage",
  reject: "bg-primary text-white",
};

/** Status badge for a quality check: a spinner while pending, then a drawn check / ! / ×. */
export function CheckIcon({ status, delay = 0 }: { status: QualityStatus | "pending"; delay?: number }) {
  if (status === "pending") {
    return (
      <span aria-hidden="true" className="flex size-5 shrink-0 items-center justify-center">
        <span className="size-3.5 animate-spin rounded-full border-2 border-white/15 border-t-white/60" />
      </span>
    );
  }
  return (
    <motion.span
      aria-hidden="true"
      className={cn("flex size-5 shrink-0 items-center justify-center rounded-full", TONE[status])}
      initial={{ scale: 0.4, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ type: "spring", stiffness: 420, damping: 24, delay }}
    >
      <svg viewBox="0 0 20 20" className="size-4" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round">
        {PATHS[status].map((d, index) => (
          <motion.path
            key={d}
            d={d}
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 0.28, ease: "easeOut", delay: delay + 0.08 + index * 0.08 }}
          />
        ))}
      </svg>
    </motion.span>
  );
}
