"use client";

import { motion } from "motion/react";
import { useState } from "react";

/** Counts how often `value` changed since mount (0 on first render). */
function useChangeCount(value: unknown): number {
  const [previous, setPrevious] = useState(value);
  const [count, setCount] = useState(0);
  if (!Object.is(previous, value)) {
    setPrevious(value);
    setCount((c) => c + 1);
  }
  return count;
}

/**
 * Briefly tints its (relative + isolate) parent terracotta whenever `value`
 * changes, e.g. a line total after a rate edit. Opacity only, so it is cheap.
 */
export function ChangeFlash({ value }: { value: unknown }) {
  const count = useChangeCount(value);
  if (count === 0) return null;
  return (
    <motion.span
      key={count}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 -z-10 rounded-[inherit] bg-terracotta-soft"
      initial={{ opacity: 1 }}
      animate={{ opacity: 0 }}
      transition={{ duration: 0.9, ease: "easeOut" }}
    />
  );
}
