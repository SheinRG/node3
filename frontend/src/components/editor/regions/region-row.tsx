"use client";

import { Check, Eye, EyeOff, MoreHorizontal, Trash2, X } from "lucide-react";
import { useState } from "react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { REGION_TYPE_META, REGION_TYPES } from "@/data/region-types";
import { formatRft, formatSqft, type RegionMeasurement } from "@/lib/estimation";
import { cn } from "@/lib/utils";
import { useEditorStore } from "@/stores/editor-store";
import type { Region } from "@/types/project";

function areaLabel(m: RegionMeasurement | undefined): string | null {
  if (!m) return null;
  return m.lengthRft !== null ? formatRft(m.lengthRft) : formatSqft(m.netAreaSqft);
}

/** One region in the list: select, hover-sync, rename, retype, hide, delete, accept/reject suggestions. */
export function RegionRow({ region, measurement }: { region: Region; measurement?: RegionMeasurement }) {
  const selected = useEditorStore((s) => s.selectedRegionIds.includes(region.id));
  const hovered = useEditorStore((s) => s.hoveredRegionId === region.id);
  const [editing, setEditing] = useState(false);
  const store = useEditorStore.getState;
  const meta = REGION_TYPE_META[region.type];
  const area = areaLabel(measurement);

  const rename = (value: string) => {
    setEditing(false);
    const name = value.trim();
    if (name && name !== region.label) store().updateRegion(region.id, { label: name });
  };

  return (
    <li
      className={cn(
        "group flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm transition-colors",
        selected ? "bg-terracotta-soft" : hovered ? "bg-accent" : "hover:bg-accent",
      )}
      onMouseEnter={() => store().setHoveredRegion(region.id)}
      onMouseLeave={() => store().setHoveredRegion(null)}
    >
      <span className="size-3 shrink-0 rounded-[4px]" style={{ backgroundColor: meta.color }} aria-hidden="true" />
      {editing ? (
        <input
          autoFocus
          defaultValue={region.label}
          aria-label="Region name"
          className="h-7 min-w-0 flex-1 rounded-md border bg-card px-2 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
          onBlur={(e) => rename(e.currentTarget.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") rename(e.currentTarget.value);
            if (e.key === "Escape") setEditing(false);
          }}
        />
      ) : (
        <button
          type="button"
          className={cn("min-w-0 flex-1 truncate text-left outline-none focus-visible:underline", !region.visible && "text-muted-foreground line-through")}
          onClick={(e) => store().selectRegion(region.id, e.shiftKey)}
          onDoubleClick={() => setEditing(true)}
          aria-pressed={selected}
        >
          {region.label}
          {region.suggested && <span className="ml-1.5 rounded bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground uppercase">Suggested</span>}
        </button>
      )}
      {area && !region.suggested && <span className="tabular shrink-0 text-xs text-muted-foreground">{area}</span>}
      {region.suggested ? (
        <>
          <button type="button" aria-label={`Accept ${region.label}`} title="Accept" className="rounded p-1 text-sage hover:bg-sage-soft" onClick={() => store().acceptSuggested(region.id)}>
            <Check className="size-4" aria-hidden="true" />
          </button>
          <button type="button" aria-label={`Reject ${region.label}`} title="Reject" className="rounded p-1 text-muted-foreground hover:bg-muted" onClick={() => store().rejectSuggested(region.id)}>
            <X className="size-4" aria-hidden="true" />
          </button>
        </>
      ) : (
        <button
          type="button"
          aria-label={region.visible ? `Hide ${region.label}` : `Show ${region.label}`}
          title={region.visible ? "Hide" : "Show"}
          className="rounded p-1 text-muted-foreground opacity-70 hover:bg-muted hover:text-foreground group-hover:opacity-100"
          onClick={() => store().toggleRegionVisibility(region.id)}
        >
          {region.visible ? <Eye className="size-3.5" aria-hidden="true" /> : <EyeOff className="size-3.5" aria-hidden="true" />}
        </button>
      )}
      <DropdownMenu>
        <DropdownMenuTrigger aria-label={`More actions for ${region.label}`} className="rounded p-1 text-muted-foreground outline-none hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50">
          <MoreHorizontal className="size-4" aria-hidden="true" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-44">
          <DropdownMenuItem onSelect={() => setEditing(true)}>Rename</DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuLabel className="text-xs text-muted-foreground">Change type</DropdownMenuLabel>
          {REGION_TYPES.filter((t) => t !== region.type).map((t) => (
            <DropdownMenuItem key={t} onSelect={() => store().setRegionType(region.id, t)}>
              <span className="size-2.5 rounded-full" style={{ backgroundColor: REGION_TYPE_META[t].color }} aria-hidden="true" />
              {REGION_TYPE_META[t].label}
            </DropdownMenuItem>
          ))}
          <DropdownMenuSeparator />
          <DropdownMenuItem variant="destructive" onSelect={() => store().requestRemoveRegions([region.id])}>
            <Trash2 aria-hidden="true" /> Delete
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </li>
  );
}
