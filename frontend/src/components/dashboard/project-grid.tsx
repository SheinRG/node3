"use client";

import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { projectCoverPath, type ProjectSummary } from "@/lib/projects";
import { DeleteProjectDialog } from "./delete-project-dialog";
import { EmptyState } from "./empty-state";
import { ErrorState } from "./error-state";
import { ProjectCard } from "./project-card";
import { RenameProjectDialog } from "./rename-project-dialog";
import { ProjectGridSkeleton } from "./shimmer";
import { useProjectList } from "./use-project-list";

interface ProjectGridProps {
  hasSample: boolean;
  creating: boolean;
  onCreate: () => void;
}

type DialogState = { kind: "rename" | "delete"; project: ProjectSummary; open: boolean } | null;

export function ProjectGrid({ hasSample, creating, onCreate }: ProjectGridProps) {
  const { state, covers, pendingIds, reload, rename, duplicate, remove } = useProjectList();
  const [dialog, setDialog] = useState<DialogState>(null);

  if (state.status === "loading") return <ProjectGridSkeleton />;
  if (state.status === "error") {
    return <ErrorState title="We couldn't load your projects" message={state.message} onRetry={reload} />;
  }
  if (state.projects.length === 0) {
    return <EmptyState hasSample={hasSample} creating={creating} onCreate={onCreate} />;
  }

  const closeDialog = (open: boolean) => {
    if (!open) setDialog((d) => (d ? { ...d, open: false } : d));
  };

  return (
    <>
      <h2 className="sr-only">Your projects</h2>
      <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        <AnimatePresence initial={false} mode="popLayout">
          {state.projects.map((project) => {
            const cover = projectCoverPath(project);
            return (
              <motion.li
                key={project.id}
                layout
                initial={{ opacity: 0, scale: 0.97 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.97 }}
                transition={{ type: "spring", stiffness: 300, damping: 30 }}
              >
                <ProjectCard
                  project={project}
                  coverUrl={cover ? (covers[cover] ?? null) : null}
                  now={state.loadedAt}
                  pending={pendingIds.has(project.id)}
                  onDuplicate={() => void duplicate(project)}
                  onRename={() => setDialog({ kind: "rename", project, open: true })}
                  onDelete={() => setDialog({ kind: "delete", project, open: true })}
                />
              </motion.li>
            );
          })}
        </AnimatePresence>
      </ul>

      <RenameProjectDialog
        project={dialog?.kind === "rename" ? dialog.project : null}
        open={dialog?.kind === "rename" && dialog.open}
        onOpenChange={closeDialog}
        onRename={(project, name) => void rename(project, name)}
      />
      <DeleteProjectDialog
        project={dialog?.kind === "delete" ? dialog.project : null}
        open={dialog?.kind === "delete" && dialog.open}
        onOpenChange={closeDialog}
        onConfirm={(project) => void remove(project)}
      />
    </>
  );
}
