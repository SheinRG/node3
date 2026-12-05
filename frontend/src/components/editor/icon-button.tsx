"use client";

import type { ComponentProps, ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

interface IconButtonProps extends Omit<ComponentProps<typeof Button>, "aria-label" | "children"> {
  /** accessible name, also the tooltip text */
  label: string;
  /** optional key hint shown in the tooltip, e.g. "Ctrl+Z" */
  shortcut?: string;
  side?: "top" | "bottom" | "left" | "right";
  children: ReactNode;
}

/**
 * Icon-only button with a tooltip and aria-label. Disabled buttons stay
 * focusable (aria-disabled) so keyboard users still get the tooltip.
 */
export function IconButton({
  label,
  shortcut,
  side = "bottom",
  disabled,
  onClick,
  className,
  variant = "ghost",
  size = "icon",
  children,
  ...props
}: IconButtonProps) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          {...props}
          variant={variant}
          size={size}
          aria-label={label}
          aria-disabled={disabled || undefined}
          onClick={disabled ? undefined : onClick}
          className={cn(disabled && "cursor-not-allowed opacity-45 hover:bg-transparent", className)}
        >
          {children}
        </Button>
      </TooltipTrigger>
      <TooltipContent side={side}>
        {label}
        {shortcut && <kbd className="ml-1 font-sans text-[11px] opacity-70">{shortcut}</kbd>}
      </TooltipContent>
    </Tooltip>
  );
}
