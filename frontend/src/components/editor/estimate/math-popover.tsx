"use client";

import type { ReactNode } from "react";
import { Popover, PopoverContent, PopoverHeader, PopoverTitle, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

export interface MathLine {
  label: string;
  formula: string;
}

interface MathPopoverProps {
  title: string;
  lines: readonly MathLine[];
  note?: ReactNode;
  /** the displayed value, which becomes the trigger */
  children: ReactNode;
  className?: string;
  align?: "start" | "center" | "end";
}

/**
 * "Show the math": the value is a button; clicking it shows the exact formula
 * with the real numbers plugged in, straight from the estimation engine.
 */
export function MathPopover({ title, lines, note, children, className, align = "end" }: MathPopoverProps) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          className={cn(
            "tabular cursor-help rounded-sm text-right underline decoration-muted-foreground/50 decoration-dotted underline-offset-4 transition-colors outline-none hover:text-primary hover:decoration-primary focus-visible:ring-3 focus-visible:ring-ring/50 data-[state=open]:text-primary",
            className,
          )}
        >
          {children}
          <span className="sr-only"> (show the math)</span>
        </button>
      </PopoverTrigger>
      <PopoverContent align={align} className="w-[22rem] max-w-[calc(100vw-2rem)] gap-3 p-3.5">
        <PopoverHeader>
          <PopoverTitle className="text-sm">{title}</PopoverTitle>
        </PopoverHeader>
        <dl className="space-y-2.5">
          {lines.map((line) => (
            <div key={line.label}>
              <dt className="text-[11px] font-medium tracking-wide text-muted-foreground uppercase">{line.label}</dt>
              <dd className="mt-0.5 rounded-md bg-muted/60 px-2 py-1.5 font-mono text-xs leading-relaxed break-words">
                {line.formula}
              </dd>
            </div>
          ))}
        </dl>
        {note && <p className="text-xs leading-relaxed text-muted-foreground">{note}</p>}
      </PopoverContent>
    </Popover>
  );
}
