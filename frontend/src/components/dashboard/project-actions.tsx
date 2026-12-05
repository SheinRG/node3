"use client";

import { ArrowUpRight, Copy, PencilLine, Trash2, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

interface ProjectActionsProps {
  href: string;
  name: string;
  onDuplicate: () => void;
  onRename: () => void;
  onDelete: () => void;
}

function IconAction({
  label,
  target,
  icon: Icon,
  onClick,
  destructive = false,
}: {
  label: string;
  target: string;
  icon: LucideIcon;
  onClick: () => void;
  destructive?: boolean;
}) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          type="button"
          size="icon"
          variant="ghost"
          aria-label={`${label} ${target}`}
          onClick={onClick}
          className={cn(
            "bg-white/90 text-foreground shadow-soft backdrop-blur hover:bg-white",
            destructive && "hover:text-destructive",
          )}
        >
          <Icon aria-hidden="true" />
        </Button>
      </TooltipTrigger>
      <TooltipContent side="top">{label}</TooltipContent>
    </Tooltip>
  );
}

/**
 * Hover / focus reveal bar on a project card. Always visible on touch
 * screens, where there is no hover.
 */
export function ProjectActions({ href, name, onDuplicate, onRename, onDelete }: ProjectActionsProps) {
  return (
    <div
      className={cn(
        "absolute inset-x-0 bottom-0 z-10 flex items-end justify-between gap-2 bg-linear-to-t from-black/55 to-transparent p-3 pt-12",
        "opacity-0 transition-opacity duration-200 group-focus-within:opacity-100 group-hover:opacity-100 [@media(hover:none)]:opacity-100",
      )}
    >
      <Button asChild size="sm" className="h-8 bg-white px-3 text-foreground shadow-soft hover:bg-white/90">
        <Link href={href} aria-label={`Open ${name}`}>
          Open
          <ArrowUpRight aria-hidden="true" />
        </Link>
      </Button>
      <div className="flex items-center gap-1.5">
        <IconAction label="Duplicate" target={name} icon={Copy} onClick={onDuplicate} />
        <IconAction label="Rename" target={name} icon={PencilLine} onClick={onRename} />
        <IconAction label="Delete" target={name} icon={Trash2} onClick={onDelete} destructive />
      </div>
    </div>
  );
}
