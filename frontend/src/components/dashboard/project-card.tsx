"use client";

import { CircleCheck, Loader2 } from "lucide-react";
import { motion } from "motion/react";
import Link from "next/link";
import { formatEstimate, formatRelativeTime, STATUS_LABEL, type ProjectSummary } from "@/lib/projects";
import { cn } from "@/lib/utils";
import type { ProjectStatus } from "@/types/project";
import { ProjectActions } from "./project-actions";
import { ProjectThumbnail } from "./project-thumbnail";
import { Shimmer } from "./shimmer";

function StatusChip({ status }: { status: ProjectStatus }) {
  const estimated = status === "estimated";
  return (
    <span
      className={cn(
        "inline-flex h-6 items-center gap-1 rounded-full border px-2.5 text-xs font-medium backdrop-blur",
        estimated ? "border-sage/20 bg-sage-soft/95 text-sage" : "border-border bg-card/95 text-muted-foreground",
      )}
    >
      {estimated ? <CircleCheck className="size-3.5" aria-hidden="true" /> : null}
      {STATUS_LABEL[status]}
    </span>
  );
}

interface ProjectCardProps {
  project: ProjectSummary;
  coverUrl: string | null;
  now: number;
  pending: boolean;
  onDuplicate: () => void;
  onRename: () => void;
  onDelete: () => void;
}

export function ProjectCard({ project, coverUrl, now, pending, onDuplicate, onRename, onDelete }: ProjectCardProps) {
  const href = `/project/${project.id}`;
  const estimate = formatEstimate(project.last_total);

  return (
    <motion.article
      whileHover={pending ? undefined : { y: -4 }}
      transition={{ type: "spring", stiffness: 300, damping: 30 }}
      aria-busy={pending || undefined}
      className="group relative flex h-full flex-col rounded-2xl border bg-card shadow-soft"
    >
      {/* Lifted shadow fades in on hover (opacity only, no animated box-shadow). */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-2xl opacity-0 shadow-lifted transition-opacity duration-300 group-hover:opacity-100"
      />

      <div className="relative aspect-4/3 overflow-hidden rounded-t-2xl border-b">
        <ProjectThumbnail key={coverUrl ?? "none"} url={coverUrl} />
        <div className="pointer-events-none absolute top-3 left-3 z-10">
          <StatusChip status={project.status} />
        </div>
        {pending ? (
          <div className="absolute inset-0 z-10 flex items-end bg-card/40 p-3">
            <Shimmer className="absolute inset-0 rounded-none bg-transparent" />
            <span className="relative inline-flex items-center gap-1.5 rounded-full bg-card px-2.5 py-1 text-xs font-medium shadow-soft">
              <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
              Duplicating…
            </span>
          </div>
        ) : (
          <ProjectActions
            href={href}
            name={project.name}
            onDuplicate={onDuplicate}
            onRename={onRename}
            onDelete={onDelete}
          />
        )}
      </div>

      <div className="flex flex-1 flex-col p-4">
        <h3 className="truncate text-[15px] font-medium">
          {pending ? (
            project.name
          ) : (
            <Link
              href={href}
              className="rounded-sm outline-none after:absolute after:inset-0 after:rounded-2xl focus-visible:after:ring-3 focus-visible:after:ring-ring/50"
            >
              {project.name}
            </Link>
          )}
        </h3>
        <p className="mt-0.5 text-[13px] text-muted-foreground">
          Edited {formatRelativeTime(project.updated_at, now)}
        </p>
        <div className="mt-4 flex items-baseline justify-between gap-3 border-t pt-3">
          <span className="text-xs text-muted-foreground">Estimate</span>
          {estimate ? (
            <span className="tabular text-sm font-medium">{estimate}</span>
          ) : (
            <span className="text-[13px] text-muted-foreground">No estimate yet</span>
          )}
        </div>
      </div>
    </motion.article>
  );
}
