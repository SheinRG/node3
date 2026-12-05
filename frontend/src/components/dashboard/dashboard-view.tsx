"use client";

import { Loader2, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DashboardShell } from "./dashboard-shell";
import { LocalModeBanner, LocalModeChip } from "./local-mode";
import { ProjectGrid } from "./project-grid";
import { useCreateProject } from "./use-create-project";

/** Project dashboard. Projects are stored in this browser, so there is no sign-in. */
export function DashboardView({ hasSample }: { hasSample: boolean }) {
  const { creating, create } = useCreateProject();

  return (
    <DashboardShell actions={<LocalModeChip />}>
      <LocalModeBanner />
      <section className="mb-10 flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <p className="text-xs font-medium tracking-[0.16em] text-primary uppercase">Your studio</p>
          <h1 className="mt-2 truncate font-display text-4xl leading-[1.05] sm:text-5xl">Hello there.</h1>
          <p className="mt-2 text-[15px] text-muted-foreground">
            Facade studies, design variants and estimates, all in one place.
          </p>
        </div>
        <Button
          type="button"
          onClick={() => void create()}
          disabled={creating}
          aria-busy={creating}
          className="h-11 shrink-0 px-5 text-[15px]"
        >
          {creating ? <Loader2 className="animate-spin" aria-hidden="true" /> : <Plus aria-hidden="true" />}
          {creating ? "Creating…" : "New project"}
        </Button>
      </section>
      <ProjectGrid hasSample={hasSample} creating={creating} onCreate={() => void create()} />
    </DashboardShell>
  );
}
