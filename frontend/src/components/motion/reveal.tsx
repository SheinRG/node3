"use client";

import { motion, type Variants } from "motion/react";
import type { ReactNode } from "react";

/** Shared ease-out curve for entrances (fast start, soft landing). */
export const EASE_OUT = [0.22, 1, 0.36, 1] as const;

type RevealTag = "div" | "section" | "article" | "header" | "ol" | "ul" | "li";

const VIEWPORT = { once: true, margin: "0px 0px -12% 0px" } as const;

interface RevealProps {
  children: ReactNode;
  className?: string;
  /** Seconds to wait after entering the viewport. Keep it under 0.3. */
  delay?: number;
  /** Rise distance in px. Reduced motion turns this into a plain fade. */
  y?: number;
  as?: RevealTag;
}

/** Fades and lifts its children in once, the first time they scroll into view. */
export function Reveal({ children, className, delay = 0, y = 12, as = "div" }: RevealProps) {
  const Component = motion[as];
  return (
    <Component
      className={className}
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={VIEWPORT}
      transition={{ duration: 0.4, ease: EASE_OUT, delay }}
    >
      {children}
    </Component>
  );
}

const itemVariants: Variants = {
  hidden: { opacity: 0, y: 14 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.4, ease: EASE_OUT } },
};

interface RevealGroupProps {
  children: ReactNode;
  className?: string;
  /** Seconds between children. 4 items × 0.06 keeps the last one under 300ms. */
  stagger?: number;
  delay?: number;
  as?: RevealTag;
}

/** Stagger container: its <RevealItem> children reveal one after another when the group enters view. */
export function RevealGroup({
  children,
  className,
  stagger = 0.06,
  delay = 0,
  as = "div",
}: RevealGroupProps) {
  const Component = motion[as];
  return (
    <Component
      className={className}
      initial="hidden"
      whileInView="visible"
      viewport={VIEWPORT}
      variants={{
        hidden: {},
        visible: { transition: { staggerChildren: stagger, delayChildren: delay } },
      }}
    >
      {children}
    </Component>
  );
}

/** A child of <RevealGroup>; inherits the group's timing. */
export function RevealItem({
  children,
  className,
  as = "div",
}: {
  children: ReactNode;
  className?: string;
  as?: RevealTag;
}) {
  const Component = motion[as];
  return (
    <Component className={className} variants={itemVariants}>
      {children}
    </Component>
  );
}
