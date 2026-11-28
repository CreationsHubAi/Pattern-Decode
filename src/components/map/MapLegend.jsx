import React from "react";
import { NODE_TYPES, nodeColor } from "@/lib/nodeTypes";

export default function MapLegend({ counts }) {
  return (
    <div className="flex flex-wrap gap-x-4 gap-y-2">
      {Object.entries(NODE_TYPES).map(([key, meta]) => (
        <div key={key} className="flex items-center gap-1.5">
          <span
            className="h-1.5 w-1.5 rounded-full"
            style={{ background: nodeColor(key) }}
          />
          <span className="label-xs text-muted-foreground/80">
            {meta.label}
            {counts?.[key] ? ` · ${counts[key]}` : ""}
          </span>
        </div>
      ))}
    </div>
  );
}