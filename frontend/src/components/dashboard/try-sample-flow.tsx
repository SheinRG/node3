"use client";

import { Circle, CircleCheck, Loader2 } from "lucide-react";
import { motion } from "motion/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { HouseElevation } from "@/components/brand/house-elevation";
import { Wordmark } from "@/components/brand/wordmark";
import { Button } from "@/components/ui/button";
import { createProject, projectErrorMessage } from "@/lib/projects";
import { ensureSession } from "@/lib/supabase/auth";
import { cn } from "@/lib/utils";
import { ErrorState } from "./error-state";

const STEPS = ["Starting a guest session", "Creating your sample project", "Opening the editor"] as const;

/** Signs in as a guest if needed, creates "Sample house" and hands over to the editor. */
export function TrySampleFlow({ sampleId, localMode = false }: { sampleId: string; localMode?: boolean }) {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const started = useRef(false);

  const start = useCallback(async () => {
    if (!localMode) {
      const session = await ensureSession();
      if (!session.ok) {
        setError(session.message);
        return;
      }
    }
    setStep(1);
    try {
      const project = await createProject("Sample house");
      setStep(2);
      router.replace(`/project/${project.id}?sample=${encodeURIComponent(sampleId)}`);
    } catch (err) {
      setError(projectErrorMessage(err));
    }
  }, [router, sampleId, localMode]);

  useEffect(() => {
    // Guard against React StrictMode running the effect twice (two projects).
    if (started.current) return;
    started.current = true;
    void start();
  }, [start]);

  function retry() {
    setError(null);
    setStep(0);
    void start();
  }

  return (
    <main className="flex min-h-dvh flex-1 flex-col items-center justify-center bg-blueprint px-4 py-12">
      <Wordmark href="/" className="mb-8" />
      {error ? (
        <ErrorState title="We couldn't open the sample" message={error} onRetry={retry} className="w-full max-w-md">
          <Button asChild variant="link" className="mt-2 text-muted-foreground">
            <Link href="/">Back to home</Link>
          </Button>
        </ErrorState>
      ) : (
        <motion.section
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, ease: "easeOut" }}
          aria-labelledby="sample-title"
          className="w-full max-w-md rounded-2xl border bg-card p-6 shadow-lifted sm:p-8"
        >
          <div className="relative overflow-hidden rounded-xl border bg-background px-8 py-6">
            <HouseElevation caption="Sample house" className="text-sage/70" />
            <div
              aria-hidden="true"
              className="absolute inset-x-0 top-0 h-full animate-shimmer bg-linear-to-r from-transparent via-terracotta-soft/80 to-transparent"
            />
          </div>

          <h1 id="sample-title" className="mt-6 font-display text-3xl leading-tight">
            Setting up your sample
          </h1>
          <p className="mt-1.5 text-sm text-muted-foreground">No account needed. This takes a few seconds.</p>

          <div className="mt-6 h-1 overflow-hidden rounded-full bg-muted" aria-hidden="true">
            <motion.div
              className="h-full origin-left rounded-full bg-primary"
              initial={{ scaleX: 0.08 }}
              animate={{ scaleX: (step + 1) / STEPS.length }}
              transition={{ type: "spring", stiffness: 300, damping: 30 }}
            />
          </div>

          <ol className="mt-5 grid gap-3" aria-live="polite">
            {STEPS.map((label, index) => {
              const state = index < step ? "done" : index === step ? "active" : "pending";
              return (
                <li
                  key={label}
                  aria-current={state === "active" ? "step" : undefined}
                  className={cn(
                    "flex items-center gap-3 text-sm transition-opacity duration-300",
                    state === "pending" ? "opacity-50" : "opacity-100",
                  )}
                >
                  {state === "done" ? (
                    <CircleCheck className="size-4 text-sage" aria-hidden="true" />
                  ) : state === "active" ? (
                    <Loader2 className="size-4 animate-spin text-primary" aria-hidden="true" />
                  ) : (
                    <Circle className="size-4 text-muted-foreground" aria-hidden="true" />
                  )}
                  <span className={state === "active" ? "font-medium" : undefined}>{label}</span>
                  <span className="sr-only">
                    {state === "done" ? "(done)" : state === "active" ? "(in progress)" : ""}
                  </span>
                </li>
              );
            })}
          </ol>
        </motion.section>
      )}
    </main>
  );
}
