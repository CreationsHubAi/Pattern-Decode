import React from "react";
import NodeImage from "@/components/media/NodeImage";
import { mediaLabel, nodeMedia } from "@/lib/mediaTypes";

export default function MediaGallery({ nodes, selectedId, onSelect }) {
  const items = (nodes || []).filter((node) => node.image_url);
  if (!items.length) return null;

  return (
    <section className="mt-6">
      <div className="flex items-baseline justify-between">
        <span className="label-xs text-muted-foreground/55">Media in view</span>
        <span className="label-xs text-muted-foreground/35">{items.length}</span>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
        {items.map((node) => (
          <button
            key={node.id}
            type="button"
            onClick={() => onSelect(node.id)}
            className={`group overflow-hidden rounded-sm border text-left transition-colors ${
              node.id === selectedId
                ? "border-primary/50 bg-primary/5"
                : "border-border/60 bg-card/30 hover:border-primary/30"
            }`}
          >
            <div className="map-field flex h-28 items-center justify-center overflow-hidden border-b border-border/50">
              <NodeImage node={node} className="h-28 w-full object-contain" fittingType="fit" />
            </div>
            <div className="px-2.5 py-2">
              <div className="truncate text-[12px] leading-snug text-foreground/90">{node.label}</div>
              <div className="label-xs mt-1 text-muted-foreground/50">{mediaLabel(nodeMedia(node))}</div>
            </div>
          </button>
        ))}
      </div>
    </section>
  );
}