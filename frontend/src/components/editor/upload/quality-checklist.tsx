"use client";

import { motion } from "motion/react";
import type { QualityCheckId, QualityReport } from "@/lib/imaging/quality";
import { cn } from "@/lib/utils";
import { CheckIcon } from "./check-icon";

const ORDER: { id: QualityCheckId; label: string }[] = [
  { id: "resolution", label: "Resolution" },
  { id: "sharpness", label: "Sharpness" },
  { id: "brightness", label: "Lighting" },
  { id: "framing", label: "Framing" },
];

/** Seconds between checklist items ticking. */
export const CHECK_STAGGER = 0.16;
/** When the last item has ticked; the verdict appears after this. */
export const CHECKLIST_DURATION = CHECK_STAGGER * (ORDER.length - 1) + 0.35;

/** The four photo checks; pending rows spin, then each ticks in sequence. */
export function QualityChecklist({ report }: { report: QualityReport | null }) {
  return (
    <ul className="grid gap-3" aria-label="Photo quality checks">
      {ORDER.map((item, index) => {
        const check = report?.checks.find((c) => c.id === item.id) ?? null;
        const delay = index * CHECK_STAGGER;
        return (
          <li key={item.id} className="flex gap-3">
            <CheckIcon key={check ? "done" : "pending"} status={check?.status ?? "pending"} delay={delay} />
            <div className="min-w-0">
              <p className="text-sm font-medium text-stone-100">
                {check?.label ?? item.label}
                {check && check.status !== "pass" && (
                  <span className="sr-only">: {check.status === "warn" ? "warning" : "failed"}</span>
                )}
              </p>
              {check ? (
                <motion.p
                  className={cn(
                    "mt-0.5 text-xs leading-relaxed",
                    check.status === "reject" ? "text-orange-300" : "text-stone-400",
                  )}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: 0.25, delay }}
                >
                  {check.detail}
                </motion.p>
              ) : (
                <p className="mt-0.5 text-xs text-stone-500">Checking…</p>
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
