"use client";

import { Columns2, Eye } from "lucide-react";
import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { useDesignView } from "@/lib/editor/design-view-store";

/** Before/after split and "hold to see original". */
export function ViewControls() {
  const compare = useDesignView((s) => s.compare);
  const showOriginal = useDesignView((s) => s.showOriginal);
  const { setCompare, setShowOriginal } = useDesignView.getState();

  // Leaving the design step resets the view.
  useEffect(() => () => useDesignView.setState({ compare: false, showOriginal: false }), []);

  const hold = () => setShowOriginal(true);
  const release = () => setShowOriginal(false);

  return (
    <div className="grid grid-cols-2 gap-2">
      <Button variant={compare ? "default" : "outline"} size="sm" aria-pressed={compare} onClick={() => setCompare(!compare)}>
        <Columns2 aria-hidden="true" /> Before / after
      </Button>
      <Button
        variant={showOriginal ? "default" : "outline"}
        size="sm"
        onPointerDown={hold}
        onPointerUp={release}
        onPointerLeave={release}
        onKeyDown={(e) => (e.key === " " || e.key === "Enter") && hold()}
        onKeyUp={release}
        onBlur={release}
      >
        <Eye aria-hidden="true" /> Hold for original
      </Button>
    </div>
  );
}
