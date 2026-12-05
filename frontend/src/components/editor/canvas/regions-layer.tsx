"use client";

import type Konva from "konva";
import type { KonvaEventObject } from "konva/lib/Node";
import { useEffect, useRef, useState } from "react";
import { Group, Layer, Line, Rect } from "react-konva";
import { REGION_TYPE_META } from "@/data/region-types";
import { regionOutlines } from "@/lib/editor/region-actions";
import { useEditorStore } from "@/stores/editor-store";
import type { Region } from "@/types/project";

/** Marching-ants offset shared by every selected outline (one animation frame loop). */
function useMarchingOffset(active: boolean): number {
  const [offset, setOffset] = useState(0);
  useEffect(() => {
    if (!active || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let frame = 0;
    const tick = (time: number) => {
      setOffset(-(time / 60) % 16);
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [active]);
  return offset;
}

interface OutlineProps {
  region: Region;
  selected: boolean;
  hovered: boolean;
  showFill: boolean;
  showOutline: boolean;
  interactive: boolean;
  dashOffset: number;
}

function RegionOutline({ region, selected, hovered, showFill, showOutline, interactive, dashOffset }: OutlineProps) {
  const ref = useRef<Konva.Group>(null);
  const color = REGION_TYPE_META[region.type].color;
  const outlines = regionOutlines(region.mask);
  const fillOpacity = !showFill ? 0 : selected ? 0.34 : hovered ? 0.28 : region.suggested ? 0.1 : 0.16;

  // New regions fade in instead of popping.
  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    node.opacity(0);
    node.to({ opacity: 1, duration: 0.25 });
  }, []);

  const onSelect = (event: KonvaEventObject<MouseEvent | TouchEvent>) => {
    if (!interactive) return;
    event.cancelBubble = true;
    const additive = "shiftKey" in event.evt && event.evt.shiftKey;
    useEditorStore.getState().selectRegion(region.id, additive);
  };

  return (
    <Group
      ref={ref}
      onClick={onSelect}
      onTap={onSelect}
      onMouseEnter={() => interactive && useEditorStore.getState().setHoveredRegion(region.id)}
      onMouseLeave={() => interactive && useEditorStore.getState().setHoveredRegion(null)}
    >
      {outlines.map((points, i) => (
        <Group key={i}>
          <Line points={points} closed fill={color} opacity={fillOpacity} strokeEnabled={false} />
          {(selected || hovered) && (
            <Line points={points} closed stroke="#141413" strokeWidth={3.5} strokeScaleEnabled={false} opacity={0.55} listening={false} />
          )}
          <Line
            visible={showOutline}
            points={points}
            closed
            stroke={selected ? "#FFFFFF" : color}
            strokeWidth={selected ? 2 : hovered ? 2 : 1.25}
            strokeScaleEnabled={false}
            dash={selected || region.suggested ? [6, 4] : undefined}
            dashOffset={selected ? dashOffset : 0}
            listening={false}
          />
        </Group>
      ))}
    </Group>
  );
}

/** Region overlays: fills + outlines, hover sync and click-to-select (select tool). */
export function RegionsLayer() {
  const regions = useEditorStore((s) => s.regions);
  const step = useEditorStore((s) => s.step);
  const tool = useEditorStore((s) => s.tool);
  const selected = useEditorStore((s) => s.selectedRegionIds);
  const hovered = useEditorStore((s) => s.hoveredRegionId);
  const image = useEditorStore((s) => s.image);
  const dashOffset = useMarchingOffset(selected.length > 0);

  if (step === 1 || !image) return null;
  const interactive = (step === 2 && tool === "select") || step === 4;
  // On later steps the material preview speaks for itself; only show hovered / selected outlines.
  const quiet = step >= 4;

  return (
    <Layer listening={interactive}>
      <Rect
        width={image.width}
        height={image.height}
        fill="rgba(0,0,0,0)"
        onClick={() => useEditorStore.getState().setSelectedRegionIds([])}
        onTap={() => useEditorStore.getState().setSelectedRegionIds([])}
      />
      {regions.map((region) => {
        if (!region.visible) return null;
        const isSelected = selected.includes(region.id);
        const isHovered = hovered === region.id;
        const showFill = step === 2 || (step === 4 && (isSelected || isHovered));
        if (quiet && !isSelected && !isHovered && step !== 4) return null;
        return (
          <RegionOutline
            key={region.id}
            region={region}
            selected={isSelected}
            hovered={isHovered}
            showFill={showFill}
            showOutline={!quiet || isSelected || isHovered}
            interactive={interactive}
            dashOffset={dashOffset}
          />
        );
      })}
    </Layer>
  );
}
