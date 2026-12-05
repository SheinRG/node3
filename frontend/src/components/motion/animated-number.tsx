"use client";

import {
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from "motion/react";
import { useEffect } from "react";
import { cn } from "@/lib/utils";

const defaultFormat = (n: number) => Math.round(n).toLocaleString("en-IN");

interface AnimatedNumberProps {
  value: number;
  /** Turns the in-between number into text, e.g. an Intl currency formatter. Must be deterministic. */
  format?: (n: number) => string;
  className?: string;
}

/** Springs smoothly from the previous value to `value` (no overshoot); jumps when reduced motion is on. */
export function AnimatedNumber({ value, format = defaultFormat, className }: AnimatedNumberProps) {
  const reduceMotion = useReducedMotion();
  const current = useMotionValue(value);
  const text = useTransform(current, (n) => format(n));

  useEffect(() => {
    if (reduceMotion) {
      current.jump(value);
      return;
    }
    const controls = animate(current, value, {
      type: "spring",
      visualDuration: 0.35,
      bounce: 0,
    });
    return () => controls.stop();
  }, [current, value, reduceMotion]);

  return <motion.span className={cn("tabular", className)}>{text}</motion.span>;
}
