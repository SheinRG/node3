"use client";

import Konva from "konva";
import { useEffect, useRef } from "react";
import { Circle, Group, Image as KonvaImage, Layer, Line, Text } from "react-konva";
import { useMaterialLayers, type MaterialLayerEntry } from "@/hooks/use-material-layers";
import { useDesignView } from "@/lib/editor/design-view-store";
import { useEditorStore } from "@/stores/editor-store";

/** One region's material; wipes in from the left (~350ms) when it first appears or changes. */
function WipeImage({ entry }: { entry: MaterialLayerEntry }) {
  const ref = useRef<Konva.Group>(null);
  useEffect(() => {
    const node = ref.current;
    if (!node || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    node.clipWidth(0);
    const tween = new Konva.Tween({ node, clipWidth: entry.bounds.width, duration: 0.35, easing: Konva.Easings.EaseOut });
    tween.play();
    return () => tween.destroy();
  }, [entry.key, entry.bounds.width]);
  return (
    <Group ref={ref} x={entry.bounds.x} y={entry.bounds.y} clipX={0} clipY={0} clipWidth={entry.bounds.width} clipHeight={entry.bounds.height}>
      <KonvaImage image={entry.canvas} opacity={entry.strength} listening={false} />
    </Group>
  );
}

function CompareDivider({ width, height }: { width: number; height: number }) {
  const split = useDesignView((s) => s.split);
  const scale = useEditorStore((s) => s.view.scale);
  const x = split * width;
  return (
    <Group>
      <Line points={[x, 0, x, height]} stroke="#FFFFFF" strokeWidth={2} strokeScaleEnabled={false} shadowColor="#000" shadowBlur={4} listening={false} />
      <Circle
        x={x}
        y={height / 2}
        radius={14 / scale}
        fill="#FFFFFF"
        stroke="#C2410C"
        strokeWidth={2}
        strokeScaleEnabled={false}
        draggable
        dragBoundFunc={function (pos) {
          return { x: pos.x, y: this.absolutePosition().y };
        }}
        onDragMove={(e) => useDesignView.getState().setSplit(e.target.x() / width)}
        onMouseEnter={(e) => e.target.getStage()?.container().style.setProperty("cursor", "ew-resize")}
        onMouseLeave={(e) => e.target.getStage()?.container().style.removeProperty("cursor")}
      />
      <Text x={x - 70 / scale} y={12 / scale} text="Before" fill="#FFFFFF" fontSize={13 / scale} fontStyle="600" shadowColor="#000" shadowBlur={4} listening={false} />
      <Text x={x + 14 / scale} y={12 / scale} text="After" fill="#FFFFFF" fontSize={13 / scale} fontStyle="600" shadowColor="#000" shadowBlur={4} listening={false} />
    </Group>
  );
}

/** Instant procedural material preview for the active design (steps 4 and 5). */
export function MaterialLayer() {
  const step = useEditorStore((s) => s.step);
  const image = useEditorStore((s) => s.image);
  const activeDesignId = useEditorStore((s) => s.activeDesignId);
  const { layers } = useMaterialLayers();
  const compare = useDesignView((s) => s.compare);
  const split = useDesignView((s) => s.split);
  const showOriginal = useDesignView((s) => s.showOriginal);
  const groupRef = useRef<Konva.Group>(null);

  // Switching designs crossfades the preview.
  useEffect(() => {
    const node = groupRef.current;
    if (!node) return;
    node.opacity(0.2);
    node.to({ opacity: 1, duration: 0.3 });
  }, [activeDesignId]);

  if (step < 4 || !image) return null;
  const clip = compare ? { clipX: split * image.width, clipY: 0, clipWidth: image.width, clipHeight: image.height } : {};

  return (
    <Layer listening={compare}>
      <Group ref={groupRef} visible={!showOriginal} {...clip} listening={false}>
        {layers.map((entry) => (
          <WipeImage key={entry.key} entry={entry} />
        ))}
      </Group>
      {compare && !showOriginal && <CompareDivider width={image.width} height={image.height} />}
    </Layer>
  );
}
