"use client";

import { ChevronsLeftRight } from "lucide-react";
import {
  animate,
  motion,
  useInView,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  useSpring,
  useTransform,
  type AnimationPlaybackControls,
  type MotionValue,
} from "motion/react";
import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
} from "react";
import { cn } from "@/lib/utils";

const SPRING = { stiffness: 300, damping: 30 } as const;
const SWEEP = [85, 15] as const;

const clamp = (n: number) => Math.min(100, Math.max(0, n));

export interface CompareSliderProps {
  /** Shown left of the divider. */
  before: ReactNode;
  /** Shown right of the divider; clipped with clip-path, never resized. */
  after: ReactNode;
  /** Sweep once (initial → 85 → 15 → initial) when first scrolled into view. Skipped for reduced motion. */
  autoSweep?: boolean;
  /** Divider position in percent from the left. */
  initial?: number;
  /** Corner labels, or `false` to hide them. */
  labels?: { before: string; after: string } | false;
  /** Accessible name for the slider handle. */
  label?: string;
  className?: string;
}

/** Generic before/after comparison with a spring-driven, draggable and keyboard-accessible divider. */
export function CompareSlider({
  before,
  after,
  autoSweep = false,
  initial = 50,
  labels = { before: "Before", after: "After" },
  label = "Before and after comparison",
  className,
}: CompareSliderProps) {
  const start = clamp(initial);
  const containerRef = useRef<HTMLDivElement>(null);
  const handleRef = useRef<HTMLDivElement>(null);
  const sweepRef = useRef<AnimationPlaybackControls | null>(null);
  const touchedRef = useRef(false);
  const [dragging, setDragging] = useState(false);
  const [valueNow, setValueNow] = useState(Math.round(start));

  const reduceMotion = useReducedMotion();
  const target = useMotionValue(start);
  const position = useSpring(target, SPRING);
  const clipPath = useTransform(position, (p) => `inset(0 0 0 ${p}%)`);
  const handleX = useTransform(position, (p) => `${p}%`);
  const beforeLabelOpacity = useTransform(position, [4, 18], [0, 1]);
  const afterLabelOpacity = useTransform(position, [82, 96], [1, 0]);

  useMotionValueEvent(target, "change", (v) => setValueNow(Math.round(v)));

  const inView = useInView(containerRef, { once: true, amount: 0.6 });

  useEffect(() => {
    if (!autoSweep || !inView || reduceMotion || touchedRef.current) return;
    const controls = animate(target, [start, SWEEP[0], SWEEP[1], start], {
      duration: 2.6,
      times: [0, 0.32, 0.74, 1],
      ease: "easeInOut",
      delay: 0.35,
    });
    sweepRef.current = controls;
    return () => controls.stop();
  }, [autoSweep, inView, reduceMotion, start, target]);

  function moveTo(next: number) {
    const value = clamp(next);
    target.set(value);
    if (reduceMotion) position.jump(value);
  }

  function takeOver() {
    touchedRef.current = true;
    sweepRef.current?.stop();
  }

  function percentFromPointer(clientX: number) {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0) return null;
    return ((clientX - rect.left) / rect.width) * 100;
  }

  function onPointerDown(e: PointerEvent<HTMLDivElement>) {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    takeOver();
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragging(true);
    const p = percentFromPointer(e.clientX);
    if (p !== null) moveTo(p);
    handleRef.current?.focus({ preventScroll: true });
  }

  function onPointerMove(e: PointerEvent<HTMLDivElement>) {
    if (!dragging) return;
    const p = percentFromPointer(e.clientX);
    if (p !== null) moveTo(p);
  }

  function endDrag(e: PointerEvent<HTMLDivElement>) {
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    setDragging(false);
  }

  function onKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    const step = e.shiftKey ? 10 : 2;
    const current = target.get();
    const next: Record<string, number> = {
      ArrowLeft: current - step,
      ArrowDown: current - step,
      ArrowRight: current + step,
      ArrowUp: current + step,
      PageDown: current - 10,
      PageUp: current + 10,
      Home: 0,
      End: 100,
    };
    if (!Object.hasOwn(next, e.key)) return;
    e.preventDefault();
    takeOver();
    moveTo(next[e.key]);
  }

  return (
    <div
      ref={containerRef}
      className={cn(
        "relative isolate cursor-ew-resize touch-pan-y overflow-hidden select-none",
        className,
      )}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
    >
      <div className="absolute inset-0">{before}</div>
      <motion.div className="absolute inset-0" style={{ clipPath }}>
        {after}
      </motion.div>

      {labels ? (
        <>
          <CornerLabel className="left-3 sm:left-4" style={{ opacity: beforeLabelOpacity }}>
            {labels.before}
          </CornerLabel>
          <CornerLabel className="right-3 sm:right-4" style={{ opacity: afterLabelOpacity }}>
            {labels.after}
          </CornerLabel>
        </>
      ) : null}

      <motion.div className="pointer-events-none absolute inset-0" style={{ x: handleX }}>
        <div className="absolute inset-y-0 left-0 w-0.5 -translate-x-1/2 bg-white/95 shadow-[0_0_0_1px_rgb(26_26_23/0.08),0_0_12px_rgb(26_26_23/0.25)]" />
        <motion.div
          ref={handleRef}
          role="slider"
          tabIndex={0}
          aria-label={label}
          aria-orientation="horizontal"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={valueNow}
          aria-valuetext={`${valueNow}% before, ${100 - valueNow}% after`}
          onKeyDown={onKeyDown}
          className="pointer-events-auto absolute top-1/2 left-0 grid size-11 -translate-x-1/2 -translate-y-1/2 cursor-grab place-items-center rounded-full border border-white/70 bg-white/90 text-foreground shadow-lifted backdrop-blur-md outline-none focus-visible:ring-4 focus-visible:ring-ring/60 active:cursor-grabbing"
          animate={{ scale: dragging ? 1.14 : 1 }}
          whileHover={{ scale: dragging ? 1.14 : 1.08 }}
          transition={{ type: "spring", ...SPRING }}
        >
          <ChevronsLeftRight className="size-5" aria-hidden="true" />
        </motion.div>
      </motion.div>
    </div>
  );
}

function CornerLabel({
  children,
  className,
  style,
}: {
  children: ReactNode;
  className: string;
  style: { opacity: MotionValue<number> };
}) {
  return (
    <motion.span
      aria-hidden="true"
      style={style}
      className={cn(
        "pointer-events-none absolute top-3 z-10 rounded-full border border-white/50 bg-white/80 px-2.5 py-1 text-[11px] font-medium tracking-[0.08em] text-foreground uppercase shadow-soft backdrop-blur-md sm:top-4",
        className,
      )}
    >
      {children}
    </motion.span>
  );
}
