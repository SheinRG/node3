"use client";

import { motion } from "motion/react";
import { createContext, useContext, useState, useSyncExternalStore, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { EASE_OUT } from "./reveal";

/** True while an outer PageTransition is still playing, so nested templates don't double the effect. */
const EnteringContext = createContext(false);

const noopSubscribe = () => () => {};

/**
 * Fade + 8px rise for route changes, used by `template.tsx` files.
 * Skipped during hydration so the server-rendered first paint is never hidden behind JS.
 */
export function PageTransition({ children, className }: { children: ReactNode; className?: string }) {
  const hydrated = useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  );
  const parentEntering = useContext(EnteringContext);
  const [animateIn] = useState(() => hydrated && !parentEntering);
  const [entering, setEntering] = useState(animateIn);

  return (
    <EnteringContext.Provider value={entering}>
      <motion.div
        className={cn("flex min-h-0 flex-1 flex-col", className)}
        initial={animateIn ? { opacity: 0, y: 8 } : false}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.28, ease: EASE_OUT }}
        onAnimationComplete={() => setEntering(false)}
      >
        {children}
      </motion.div>
    </EnteringContext.Provider>
  );
}
