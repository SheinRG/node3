"use client";

import { CloudOff, Loader2, RotateCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface ErrorStateProps {
  title: string;
  message: string;
  onRetry?: () => void;
  retrying?: boolean;
  className?: string;
  children?: React.ReactNode;
}

/** Calm, centred error panel with a retry action. */
export function ErrorState({ title, message, onRetry, retrying = false, className, children }: ErrorStateProps) {
  return (
    <div
      role="alert"
      className={cn(
        "flex flex-col items-center rounded-2xl border bg-card px-6 py-12 text-center shadow-soft sm:py-16",
        className,
      )}
    >
      <span className="inline-flex size-11 items-center justify-center rounded-xl bg-terracotta-soft text-primary">
        <CloudOff className="size-5" aria-hidden="true" />
      </span>
      <h2 className="mt-5 font-display text-2xl leading-tight sm:text-3xl">{title}</h2>
      <p className="mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">{message}</p>
      {onRetry ? (
        <Button
          type="button"
          variant="outline"
          onClick={onRetry}
          disabled={retrying}
          className="mt-6 h-10 bg-card px-4"
        >
          {retrying ? (
            <Loader2 className="animate-spin" aria-hidden="true" />
          ) : (
            <RotateCw aria-hidden="true" />
          )}
          {retrying ? "Trying again…" : "Try again"}
        </Button>
      ) : null}
      {children}
    </div>
  );
}
