"use client";

import { ArrowRight, Loader2, Plus } from "lucide-react";
import { motion } from "motion/react";
import Link from "next/link";
import { HouseElevation } from "@/components/brand/house-elevation";
import { Button } from "@/components/ui/button";

interface EmptyStateProps {
  hasSample: boolean;
  creating: boolean;
  onCreate: () => void;
}

export function EmptyState({ hasSample, creating, onCreate }: EmptyStateProps) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
      aria-labelledby="empty-title"
      className="overflow-hidden rounded-2xl border bg-blueprint px-5 py-12 text-center sm:px-10 sm:py-16"
    >
      <div className="mx-auto max-w-sm">
        <HouseElevation className="text-sage/70" caption="Your first elevation" />
      </div>
      <h2 id="empty-title" className="mt-8 font-display text-3xl leading-tight sm:text-4xl">
        Start with a photo of your house
      </h2>
      <p className="mx-auto mt-3 max-w-md text-[15px] leading-relaxed text-muted-foreground">
        Upload a straight-on photo of the front facade. Mark the walls and openings, try materials,
        and get a cost estimate you can audit line by line.
      </p>
      <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
        <Button
          type="button"
          onClick={onCreate}
          disabled={creating}
          aria-busy={creating}
          className="h-11 w-full px-5 text-[15px] sm:w-auto"
        >
          {creating ? <Loader2 className="animate-spin" aria-hidden="true" /> : <Plus aria-hidden="true" />}
          {creating ? "Creating project…" : "Create your first project"}
        </Button>
        {hasSample ? (
          <Button asChild variant="outline" className="h-11 w-full bg-card px-5 text-[15px] sm:w-auto">
            <Link href="/try-sample">
              Try with a sample house
              <ArrowRight aria-hidden="true" />
            </Link>
          </Button>
        ) : null}
      </div>
    </motion.section>
  );
}
